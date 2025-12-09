/**
 * HushRyd Design System Theme Module Index
 * 
 * Exports all theme-related utilities including colors, typography, spacing,
 * border radius, fonts, and accessibility.
 * 
 * Requirements: 4.1, 4.2, 4.3, 4.4
 */

// Color palette and contrast utilities
const { colors, accessiblePairs, getContrastRatio, meetsWCAGAA, meetsWCAGAALarge, hexToRgb, getRelativeLuminance } = require('./colors');

// Typography scale
const { typography } = require('./typography');

// Spacing system
const { spacing } = require('./spacing');

// Border radius system
const { borderRadius } = require('./borderRadius');

// Font scaling utilities
const fontScaling = require('./fontScaling');

// Accessibility label utilities
const accessibilityLabels = require('./accessibilityLabels');

/**
 * Complete theme object for easy access
 */
const theme = {
  colors,
  typography,
  spacing,
  borderRadius,
};

// Named exports
module.exports = {
  // Theme object
  theme,
  
  // Individual theme modules
  colors,
  typography,
  spacing,
  borderRadius,
  
  // Color utilities
  accessiblePairs,
  getContrastRatio,
  meetsWCAGAA,
  meetsWCAGAALarge,
  hexToRgb,
  getRelativeLuminance,
  
  // Font scaling
  fontScaling,
  
  // Accessibility
  accessibilityLabels,
};

// ES Module exports for compatibility
export {
  theme,
  colors,
  typography,
  spacing,
  borderRadius,
  accessiblePairs,
  getContrastRatio,
  meetsWCAGAA,
  meetsWCAGAALarge,
  hexToRgb,
  getRelativeLuminance,
  fontScaling,
  accessibilityLabels,
};
