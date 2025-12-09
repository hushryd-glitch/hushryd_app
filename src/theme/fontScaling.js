/**
 * Font Scaling Utilities
 * 
 * Pure JavaScript utilities for font scaling calculations.
 * These functions are independent of React Native for testability.
 * Requirements: 12.3
 */

/**
 * Default font scale factor (1.0 = 100%)
 */
const DEFAULT_FONT_SCALE = 1.0;

/**
 * Maximum font scale to prevent layout issues
 */
const MAX_FONT_SCALE = 2.0;

/**
 * Minimum font scale
 */
const MIN_FONT_SCALE = 0.8;

/**
 * Font size presets
 */
const fontSizes = {
  xs: 10,
  sm: 12,
  base: 14,
  md: 16,
  lg: 18,
  xl: 20,
  '2xl': 24,
  '3xl': 30,
  '4xl': 36,
};

/**
 * Calculate scaled font size based on font scale factor
 * @param {number} baseFontSize - The base font size in points
 * @param {number} fontScale - The font scale factor
 * @returns {number} The scaled font size
 */
const getScaledFontSize = (baseFontSize, fontScale) => {
  if (typeof baseFontSize !== 'number' || baseFontSize <= 0) {
    return baseFontSize;
  }
  
  if (typeof fontScale !== 'number' || isNaN(fontScale)) {
    fontScale = DEFAULT_FONT_SCALE;
  }
  
  const clampedScale = Math.max(MIN_FONT_SCALE, Math.min(MAX_FONT_SCALE, fontScale));
  
  return Math.round(baseFontSize * clampedScale);
};

/**
 * Check if font scaling is enabled based on scale value
 * @param {number} scale - The font scale value
 * @returns {boolean} True if font scale is not 1.0
 */
const isFontScalingEnabled = (scale) => {
  return scale !== 1.0;
};

/**
 * Get scaled font sizes object
 * @param {number} fontScale - The font scale factor
 * @returns {Object} Object with scaled font sizes
 */
const getScaledFontSizes = (fontScale) => {
  return Object.entries(fontSizes).reduce((acc, [key, value]) => {
    acc[key] = getScaledFontSize(value, fontScale);
    return acc;
  }, {});
};

/**
 * Get accessibility-friendly text props
 * @param {Object} options - Options for text accessibility
 * @param {boolean} [options.allowFontScaling=true] - Whether to allow font scaling
 * @param {number} [options.maxFontSizeMultiplier] - Maximum font size multiplier
 * @returns {Object} Props to spread on Text components
 */
const getAccessibleTextProps = (options = {}) => {
  const {
    allowFontScaling = true,
    maxFontSizeMultiplier = MAX_FONT_SCALE,
  } = options;
  
  return {
    allowFontScaling,
    maxFontSizeMultiplier,
  };
};

// Named exports
module.exports = {
  DEFAULT_FONT_SCALE,
  MAX_FONT_SCALE,
  MIN_FONT_SCALE,
  fontSizes,
  getScaledFontSize,
  isFontScalingEnabled,
  getScaledFontSizes,
  getAccessibleTextProps,
};

// Default export
module.exports.default = {
  DEFAULT_FONT_SCALE,
  MAX_FONT_SCALE,
  MIN_FONT_SCALE,
  fontSizes,
  getScaledFontSize,
  isFontScalingEnabled,
  getScaledFontSizes,
  getAccessibleTextProps,
};
