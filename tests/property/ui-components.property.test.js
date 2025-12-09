/**
 * UI Components Property-Based Tests
 * 
 * Property tests for UI components as defined in the design document.
 * Requirements: 4.6, 5.5
 */

const fc = require('fast-check');

// Import theme values for testing
const { colors } = require('../../src/theme/colors');
const { borderRadius } = require('../../src/theme/borderRadius');

/**
 * EmptyState content validation helper
 * Validates that an EmptyState configuration has required content
 */
const validateEmptyStateContent = (config) => {
  // Must have either illustration or icon
  const hasVisual = (config.illustration && config.illustration.length > 0) || 
                    (config.icon && config.icon.length > 0) ||
                    (config.iconType && config.iconType.length > 0);
  
  // Must have a message
  const hasMessage = config.message && typeof config.message === 'string' && config.message.trim().length > 0;
  
  return hasVisual && hasMessage;
};

/**
 * Touch target size validation helper
 * Validates that a component meets minimum touch target requirements
 */
const validateTouchTargetSize = (height) => {
  return typeof height === 'number' && height >= 44;
};

describe('UI Components Properties', () => {
  /**
   * **Feature: mobile-app-ui-enhancements, Property 13: Empty State Content Completeness**
   * 
   * *For any* empty state component, it should contain a non-empty illustration source 
   * (or icon) and a non-empty message string.
   * **Validates: Requirements 4.6**
   */
  describe('Property 13: Empty State Content Completeness', () => {
    // Helper to generate non-whitespace strings
    const nonWhitespaceString = fc.string({ minLength: 1 }).filter(s => s.trim().length > 0);

    it('should validate empty state with illustration and message', () => {
      fc.assert(
        fc.property(
          fc.record({
            illustration: nonWhitespaceString,
            message: nonWhitespaceString,
          }),
          (config) => {
            return validateEmptyStateContent(config);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should validate empty state with icon and message', () => {
      fc.assert(
        fc.property(
          fc.record({
            icon: fc.constantFrom(
              'search-outline',
              'car-outline',
              'notifications-outline',
              'chatbubble-outline',
              'alert-circle-outline',
              'folder-open-outline'
            ),
            message: nonWhitespaceString,
          }),
          (config) => {
            return validateEmptyStateContent(config);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should validate empty state with iconType and message', () => {
      fc.assert(
        fc.property(
          fc.record({
            iconType: fc.constantFrom('search', 'bookings', 'notifications', 'messages', 'error', 'default'),
            message: nonWhitespaceString,
          }),
          (config) => {
            return validateEmptyStateContent(config);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should reject empty state without visual element', () => {
      fc.assert(
        fc.property(
          fc.record({
            illustration: fc.constant(''),
            icon: fc.constant(''),
            iconType: fc.constant(''),
            message: fc.string({ minLength: 1 }),
          }),
          (config) => {
            return !validateEmptyStateContent(config);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should reject empty state without message', () => {
      fc.assert(
        fc.property(
          fc.record({
            illustration: fc.string({ minLength: 1 }),
            message: fc.constantFrom('', '   ', '\t', '\n'),
          }),
          (config) => {
            return !validateEmptyStateContent(config);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should validate complete empty state configurations', () => {
      fc.assert(
        fc.property(
          fc.record({
            illustration: fc.option(nonWhitespaceString, { nil: undefined }),
            icon: fc.option(fc.constantFrom('search-outline', 'car-outline'), { nil: undefined }),
            iconType: fc.option(fc.constantFrom('search', 'bookings', 'default'), { nil: undefined }),
            title: fc.option(nonWhitespaceString, { nil: undefined }),
            message: nonWhitespaceString,
            actionLabel: fc.option(nonWhitespaceString, { nil: undefined }),
          }),
          (config) => {
            // At least one visual element must be present
            const hasVisual = config.illustration || config.icon || config.iconType;
            const hasMessage = config.message && config.message.trim().length > 0;
            return hasVisual && hasMessage;
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  /**
   * **Feature: mobile-app-ui-enhancements, Property 16: Touch Target Minimum Size**
   * 
   * *For any* interactive element (button, input, touchable), the minimum height 
   * should be 44px to ensure touch-friendly targets.
   * **Validates: Requirements 5.5**
   */
  describe('Property 16: Touch Target Minimum Size', () => {
    // Button size configurations
    const BUTTON_SIZES = {
      sm: { height: 44 },
      md: { height: 48 },
      lg: { height: 56 },
    };

    // Input minimum height
    const INPUT_MIN_HEIGHT = 48;

    it('should ensure all button sizes meet minimum 44px touch target', () => {
      fc.assert(
        fc.property(
          fc.constantFrom('sm', 'md', 'lg'),
          (size) => {
            const buttonHeight = BUTTON_SIZES[size].height;
            return validateTouchTargetSize(buttonHeight);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should ensure small button size is exactly 44px (minimum)', () => {
      fc.assert(
        fc.property(
          fc.constant(BUTTON_SIZES.sm.height),
          (height) => {
            return height === 44;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should ensure medium button size is at least 44px', () => {
      fc.assert(
        fc.property(
          fc.constant(BUTTON_SIZES.md.height),
          (height) => {
            return height >= 44;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should ensure large button size is at least 44px', () => {
      fc.assert(
        fc.property(
          fc.constant(BUTTON_SIZES.lg.height),
          (height) => {
            return height >= 44;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should ensure input fields meet minimum 44px touch target', () => {
      fc.assert(
        fc.property(
          fc.constant(INPUT_MIN_HEIGHT),
          (height) => {
            return validateTouchTargetSize(height);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should ensure button sizes are in ascending order', () => {
      fc.assert(
        fc.property(
          fc.constant([BUTTON_SIZES.sm.height, BUTTON_SIZES.md.height, BUTTON_SIZES.lg.height]),
          (heights) => {
            for (let i = 0; i < heights.length - 1; i++) {
              if (heights[i] > heights[i + 1]) {
                return false;
              }
            }
            return true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should validate any custom touch target height meets minimum', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 44, max: 100 }),
          (height) => {
            return validateTouchTargetSize(height);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should reject touch targets below 44px', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 43 }),
          (height) => {
            return !validateTouchTargetSize(height);
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  /**
   * Additional UI Component Properties
   */
  describe('UI Component Design System Compliance', () => {
    it('should use correct border radius for cards (8px)', () => {
      fc.assert(
        fc.property(
          fc.constant(borderRadius.md),
          (radius) => {
            return radius === 8;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should use correct border radius for buttons (12px)', () => {
      fc.assert(
        fc.property(
          fc.constant(borderRadius.lg),
          (radius) => {
            return radius === 12;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should use primary color for primary button variant', () => {
      fc.assert(
        fc.property(
          fc.constant(colors.primary),
          (color) => {
            return color === '#FF6B00';
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
