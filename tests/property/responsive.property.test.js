/**
 * Responsive Scaling Property-Based Tests
 * 
 * Property tests for responsive utilities as defined in the design document.
 * Requirements: 5.1, 5.2
 */

const fc = require('fast-check');

// Mock React Native Dimensions
const mockDimensions = {
  width: 375,
  height: 667,
};

jest.mock('react-native', () => ({
  Dimensions: {
    get: jest.fn(() => mockDimensions),
  },
  PixelRatio: {
    roundToNearestPixel: jest.fn((value) => Math.round(value)),
  },
}));

// Import after mocking
const {
  scale,
  verticalScale,
  moderateScale,
  getScreenCategory,
  isSmallScreen,
  isLargeScreen,
  getMaxContentWidth,
  getCenteringPadding,
  getResponsiveFontSize,
  RESPONSIVE_CONSTANTS,
} = require('../../src/utils/responsive');

const { Dimensions } = require('react-native');

// Helper to set mock screen dimensions
const setMockDimensions = (width, height = 667) => {
  mockDimensions.width = width;
  mockDimensions.height = height;
};

describe('Responsive Scaling Properties', () => {
  beforeEach(() => {
    // Reset to default dimensions
    setMockDimensions(375, 667);
    jest.clearAllMocks();
  });

  /**
   * **Feature: mobile-app-ui-enhancements, Property 14: Responsive Font Scaling**
   * 
   * *For any* base font size S and screen width W, the scaled font size should be 
   * S * (W / 375) for screens smaller than 375px, and S for larger screens 
   * (with max scaling factor of 1.2).
   * **Validates: Requirements 5.1**
   */
  describe('Property 14: Responsive Font Scaling', () => {
    it('should scale font sizes proportionally for small screens (< 375px)', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 10, max: 32 }), // Base font size
          fc.integer({ min: 280, max: 374 }), // Small screen width
          (baseFontSize, screenWidth) => {
            setMockDimensions(screenWidth);
            
            const scaledSize = scale(baseFontSize);
            const expectedScale = screenWidth / RESPONSIVE_CONSTANTS.REFERENCE_WIDTH;
            const expectedSize = Math.round(baseFontSize * expectedScale);
            
            // Scaled size should be smaller than base for small screens
            return scaledSize <= baseFontSize && scaledSize === expectedSize;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should maintain base size or scale up moderately for medium screens (375-428px)', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 10, max: 32 }), // Base font size
          fc.integer({ min: 375, max: 428 }), // Medium screen width
          (baseFontSize, screenWidth) => {
            setMockDimensions(screenWidth);
            
            const scaledSize = scale(baseFontSize);
            const scaleFactor = screenWidth / RESPONSIVE_CONSTANTS.REFERENCE_WIDTH;
            const cappedFactor = Math.min(scaleFactor, RESPONSIVE_CONSTANTS.MAX_SCALE_FACTOR);
            const expectedSize = Math.round(baseFontSize * cappedFactor);
            
            // Scaled size should be >= base size for medium/large screens
            return scaledSize >= baseFontSize && scaledSize === expectedSize;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should cap scaling at MAX_SCALE_FACTOR (1.2) for large screens', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 10, max: 32 }), // Base font size
          fc.integer({ min: 500, max: 1024 }), // Large screen width
          (baseFontSize, screenWidth) => {
            setMockDimensions(screenWidth);
            
            const scaledSize = scale(baseFontSize);
            const maxScaledSize = Math.round(baseFontSize * RESPONSIVE_CONSTANTS.MAX_SCALE_FACTOR);
            
            // Scaled size should not exceed max scale factor
            return scaledSize <= maxScaledSize;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should always return positive values for positive inputs', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 100 }), // Positive base size
          fc.integer({ min: 200, max: 800 }), // Any screen width
          (baseSize, screenWidth) => {
            setMockDimensions(screenWidth);
            
            const scaledSize = scale(baseSize);
            return scaledSize > 0;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return integer values (rounded)', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 100 }),
          fc.integer({ min: 200, max: 800 }),
          (baseSize, screenWidth) => {
            setMockDimensions(screenWidth);
            
            const scaledSize = scale(baseSize);
            return Number.isInteger(scaledSize);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('moderateScale should apply partial scaling based on factor', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 10, max: 32 }), // Base font size
          fc.double({ min: 0, max: 1, noNaN: true }), // Scaling factor (exclude NaN)
          fc.integer({ min: 300, max: 500 }), // Screen width
          (baseFontSize, factor, screenWidth) => {
            setMockDimensions(screenWidth);
            
            const fullScaled = scale(baseFontSize);
            const moderateScaled = moderateScale(baseFontSize, factor);
            
            // Moderate scale should be between base and full scale
            const minExpected = Math.min(baseFontSize, fullScaled);
            const maxExpected = Math.max(baseFontSize, fullScaled);
            
            return moderateScaled >= minExpected - 1 && moderateScaled <= maxExpected + 1;
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  /**
   * **Feature: mobile-app-ui-enhancements, Property 15: Large Screen Max Width**
   * 
   * *For any* screen width greater than 428px, the content container should have 
   * a maximum width of 428px and be centered horizontally.
   * **Validates: Requirements 5.2**
   */
  describe('Property 15: Large Screen Max Width', () => {
    it('should return MAX_CONTENT_WIDTH (428px) for screens wider than 428px', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 429, max: 1200 }), // Large screen width
          (screenWidth) => {
            setMockDimensions(screenWidth);
            
            const maxWidth = getMaxContentWidth();
            return maxWidth === RESPONSIVE_CONSTANTS.MAX_CONTENT_WIDTH;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return full screen width for screens 428px or smaller', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 280, max: 428 }), // Small/medium screen width
          (screenWidth) => {
            setMockDimensions(screenWidth);
            
            const maxWidth = getMaxContentWidth();
            return maxWidth === screenWidth;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should calculate correct centering padding for large screens', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 429, max: 1200 }), // Large screen width
          (screenWidth) => {
            setMockDimensions(screenWidth);
            
            const padding = getCenteringPadding();
            const expectedPadding = (screenWidth - RESPONSIVE_CONSTANTS.MAX_CONTENT_WIDTH) / 2;
            
            return padding === expectedPadding && padding > 0;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return zero centering padding for small/medium screens', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 280, max: 428 }), // Small/medium screen width
          (screenWidth) => {
            setMockDimensions(screenWidth);
            
            const padding = getCenteringPadding();
            return padding === 0;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should correctly identify large screens', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 429, max: 1200 }), // Large screen width
          (screenWidth) => {
            setMockDimensions(screenWidth);
            
            return isLargeScreen() === true && getScreenCategory() === 'large';
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should correctly identify small screens', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 280, max: 374 }), // Small screen width
          (screenWidth) => {
            setMockDimensions(screenWidth);
            
            return isSmallScreen() === true && getScreenCategory() === 'small';
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should correctly identify medium screens', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 375, max: 428 }), // Medium screen width
          (screenWidth) => {
            setMockDimensions(screenWidth);
            
            return isSmallScreen() === false && 
                   isLargeScreen() === false && 
                   getScreenCategory() === 'medium';
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should ensure content width plus padding equals screen width for large screens', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 429, max: 1200 }), // Large screen width
          (screenWidth) => {
            setMockDimensions(screenWidth);
            
            const contentWidth = getMaxContentWidth();
            const padding = getCenteringPadding();
            
            // Content width + 2 * padding should equal screen width
            return contentWidth + (2 * padding) === screenWidth;
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Vertical Scaling', () => {
    it('should scale vertically based on screen height', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 10, max: 100 }), // Base size
          fc.integer({ min: 500, max: 900 }), // Screen height
          (baseSize, screenHeight) => {
            setMockDimensions(375, screenHeight);
            
            const scaledSize = verticalScale(baseSize);
            const scaleFactor = screenHeight / RESPONSIVE_CONSTANTS.REFERENCE_HEIGHT;
            const cappedFactor = Math.min(scaleFactor, RESPONSIVE_CONSTANTS.MAX_SCALE_FACTOR);
            const expectedSize = Math.round(baseSize * cappedFactor);
            
            return scaledSize === expectedSize;
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Constants Validation', () => {
    it('should have valid reference dimensions', () => {
      expect(RESPONSIVE_CONSTANTS.REFERENCE_WIDTH).toBe(375);
      expect(RESPONSIVE_CONSTANTS.REFERENCE_HEIGHT).toBe(667);
    });

    it('should have valid breakpoints', () => {
      expect(RESPONSIVE_CONSTANTS.SMALL_SCREEN_WIDTH).toBe(375);
      expect(RESPONSIVE_CONSTANTS.LARGE_SCREEN_WIDTH).toBe(428);
    });

    it('should have valid max content width', () => {
      expect(RESPONSIVE_CONSTANTS.MAX_CONTENT_WIDTH).toBe(428);
    });

    it('should have valid max scale factor', () => {
      expect(RESPONSIVE_CONSTANTS.MAX_SCALE_FACTOR).toBe(1.2);
    });
  });
});
