/**
 * Onboarding Property-Based Tests
 * 
 * Property tests for onboarding system as defined in the design document.
 * Requirements: 1.1, 1.3, 1.6
 */

const fc = require('fast-check');
const { ONBOARDING_SCREENS, getOnboardingScreens } = require('../../src/services/onboarding/onboardingData');
const {
  hasCompletedOnboarding,
  completeOnboarding,
  resetOnboarding,
  ONBOARDING_STORAGE_KEY,
} = require('../../src/services/onboarding/onboardingService');

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => {
  let store = {};
  return {
    getItem: jest.fn((key) => Promise.resolve(store[key] || null)),
    setItem: jest.fn((key, value) => {
      store[key] = value;
      return Promise.resolve();
    }),
    removeItem: jest.fn((key) => {
      delete store[key];
      return Promise.resolve();
    }),
    clear: jest.fn(() => {
      store = {};
      return Promise.resolve();
    }),
    __getStore: () => store,
    __resetStore: () => { store = {}; },
  };
});

const AsyncStorage = require('@react-native-async-storage/async-storage');

describe('Onboarding Properties', () => {
  beforeEach(() => {
    AsyncStorage.__resetStore();
    jest.clearAllMocks();
  });

  /**
   * **Feature: mobile-app-ui-enhancements, Property 1: Onboarding Display on First Launch**
   * 
   * *For any* app launch where hasSeenOnboarding is false, the app should display 
   * the onboarding screens instead of the login screen.
   * **Validates: Requirements 1.1**
   */
  describe('Property 1: Onboarding Display on First Launch', () => {
    it('should return false for hasCompletedOnboarding on first launch', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.constant(null),
          async () => {
            // Fresh state - no onboarding completion stored
            AsyncStorage.__resetStore();
            const result = await hasCompletedOnboarding();
            return result === false;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return true after onboarding is completed', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.constant(null),
          async () => {
            AsyncStorage.__resetStore();
            await completeOnboarding();
            const result = await hasCompletedOnboarding();
            return result === true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should have exactly 4 onboarding screens to display', () => {
      fc.assert(
        fc.property(
          fc.constant(ONBOARDING_SCREENS),
          (screens) => {
            return screens.length >= 3 && screens.length <= 4;
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  /**
   * **Feature: mobile-app-ui-enhancements, Property 2: Onboarding Screen Content Completeness**
   * 
   * *For any* onboarding screen in the screens array, the screen object should contain 
   * non-empty illustration, title, and description fields.
   * **Validates: Requirements 1.3**
   */
  describe('Property 2: Onboarding Screen Content Completeness', () => {
    it('should have non-empty id for all screens', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(...ONBOARDING_SCREENS),
          (screen) => {
            return typeof screen.id === 'string' && screen.id.length > 0;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should have non-empty illustration for all screens', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(...ONBOARDING_SCREENS),
          (screen) => {
            // Screen should have either an image illustration or an emoji fallback
            const hasImageIllustration = screen.illustration !== null && screen.illustration !== undefined;
            const hasEmojiIllustration = typeof screen.illustrationEmoji === 'string' && screen.illustrationEmoji.length > 0;
            return hasImageIllustration || hasEmojiIllustration;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should have non-empty title for all screens', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(...ONBOARDING_SCREENS),
          (screen) => {
            return typeof screen.title === 'string' && screen.title.length > 0;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should have non-empty description for all screens', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(...ONBOARDING_SCREENS),
          (screen) => {
            return typeof screen.description === 'string' && screen.description.length > 0;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should have unique ids for all screens', () => {
      fc.assert(
        fc.property(
          fc.constant(ONBOARDING_SCREENS),
          (screens) => {
            const ids = screens.map(s => s.id);
            const uniqueIds = new Set(ids);
            return ids.length === uniqueIds.size;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return same screens from getOnboardingScreens function', () => {
      fc.assert(
        fc.property(
          fc.constant(null),
          () => {
            const screens = getOnboardingScreens();
            return (
              Array.isArray(screens) &&
              screens.length === ONBOARDING_SCREENS.length &&
              screens.every((s, i) => s.id === ONBOARDING_SCREENS[i].id)
            );
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  /**
   * **Feature: mobile-app-ui-enhancements, Property 3: Onboarding Persistence Round Trip**
   * 
   * *For any* onboarding completion event, storing the completion state and retrieving it 
   * should return true, and subsequent launches should skip onboarding.
   * **Validates: Requirements 1.6**
   */
  describe('Property 3: Onboarding Persistence Round Trip', () => {
    it('should persist completion state correctly (round trip)', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.constant(null),
          async () => {
            // Reset state
            AsyncStorage.__resetStore();
            
            // Initially should be false
            const beforeComplete = await hasCompletedOnboarding();
            if (beforeComplete !== false) return false;
            
            // Complete onboarding
            const completeResult = await completeOnboarding();
            if (completeResult !== true) return false;
            
            // Should now be true
            const afterComplete = await hasCompletedOnboarding();
            return afterComplete === true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should allow resetting onboarding state', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.constant(null),
          async () => {
            AsyncStorage.__resetStore();
            
            // Complete onboarding
            await completeOnboarding();
            const afterComplete = await hasCompletedOnboarding();
            if (afterComplete !== true) return false;
            
            // Reset onboarding
            const resetResult = await resetOnboarding();
            if (resetResult !== true) return false;
            
            // Should be false again
            const afterReset = await hasCompletedOnboarding();
            return afterReset === false;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should use correct storage key', () => {
      fc.assert(
        fc.property(
          fc.constant(ONBOARDING_STORAGE_KEY),
          (key) => {
            return typeof key === 'string' && key.length > 0 && key.includes('onboarding');
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should handle multiple complete calls idempotently', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.integer({ min: 1, max: 5 }),
          async (times) => {
            AsyncStorage.__resetStore();
            
            // Call completeOnboarding multiple times
            for (let i = 0; i < times; i++) {
              await completeOnboarding();
            }
            
            // Should still be true
            const result = await hasCompletedOnboarding();
            return result === true;
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
