/**
 * HushRyd Responsive Scaling Utilities
 * 
 * Provides scaling functions and helpers for responsive design across all device sizes.
 * Base scaling is on 375px reference width (iPhone SE/8 width).
 * 
 * Requirements: 5.1, 5.2
 */

import { Dimensions, PixelRatio } from 'react-native';

// Reference dimensions (iPhone SE/8)
const REFERENCE_WIDTH = 375;
const REFERENCE_HEIGHT = 667;

// Screen size breakpoints
const SMALL_SCREEN_WIDTH = 375;
const LARGE_SCREEN_WIDTH = 428;

// Maximum content width for large screens
const MAX_CONTENT_WIDTH = 428;

// Maximum scaling factor to prevent oversized elements
const MAX_SCALE_FACTOR = 1.2;

/**
 * Get current screen dimensions
 * @returns {{ width: number, height: number }}
 */
const getScreenDimensions = () => {
  const { width, height } = Dimensions.get('window');
  return { width, height };
};

/**
 * Scale a size value based on screen width relative to reference width.
 * For screens smaller than 375px, scales down proportionally.
 * For larger screens, caps at MAX_SCALE_FACTOR to prevent oversized elements.
 * 
 * @param {number} size - The base size to scale
 * @returns {number} - The scaled size
 */
const scale = (size) => {
  const { width } = getScreenDimensions();
  const scaleFactor = width / REFERENCE_WIDTH;
  
  // Cap scaling factor for larger screens
  const cappedFactor = Math.min(scaleFactor, MAX_SCALE_FACTOR);
  
  return Math.round(PixelRatio.roundToNearestPixel(size * cappedFactor));
};

/**
 * Scale a size value based on screen height relative to reference height.
 * Useful for vertical spacing and heights.
 * 
 * @param {number} size - The base size to scale
 * @returns {number} - The scaled size
 */
const verticalScale = (size) => {
  const { height } = getScreenDimensions();
  const scaleFactor = height / REFERENCE_HEIGHT;
  
  // Cap scaling factor for larger screens
  const cappedFactor = Math.min(scaleFactor, MAX_SCALE_FACTOR);
  
  return Math.round(PixelRatio.roundToNearestPixel(size * cappedFactor));
};

/**
 * Moderate scale - a more subtle scaling approach.
 * Useful for font sizes and elements that shouldn't scale too dramatically.
 * 
 * @param {number} size - The base size to scale
 * @param {number} [factor=0.5] - The scaling factor (0 = no scaling, 1 = full scaling)
 * @returns {number} - The scaled size
 */
const moderateScale = (size, factor = 0.5) => {
  const { width } = getScreenDimensions();
  const scaleFactor = width / REFERENCE_WIDTH;
  
  // Apply moderate scaling with factor
  const moderatedFactor = 1 + (scaleFactor - 1) * factor;
  
  // Cap at MAX_SCALE_FACTOR
  const cappedFactor = Math.min(moderatedFactor, MAX_SCALE_FACTOR);
  
  return Math.round(PixelRatio.roundToNearestPixel(size * cappedFactor));
};

/**
 * Get the screen size category based on width.
 * 
 * @returns {'small' | 'medium' | 'large'}
 */
const getScreenCategory = () => {
  const { width } = getScreenDimensions();
  
  if (width < SMALL_SCREEN_WIDTH) {
    return 'small';
  } else if (width > LARGE_SCREEN_WIDTH) {
    return 'large';
  }
  return 'medium';
};

/**
 * Check if the current screen is considered small (< 375px width).
 * 
 * @returns {boolean}
 */
const isSmallScreen = () => {
  const { width } = getScreenDimensions();
  return width < SMALL_SCREEN_WIDTH;
};

/**
 * Check if the current screen is considered large (> 428px width).
 * 
 * @returns {boolean}
 */
const isLargeScreen = () => {
  const { width } = getScreenDimensions();
  return width > LARGE_SCREEN_WIDTH;
};

/**
 * Get the maximum content width for the current screen.
 * Returns MAX_CONTENT_WIDTH for large screens, full width for smaller screens.
 * 
 * @returns {number}
 */
const getMaxContentWidth = () => {
  const { width } = getScreenDimensions();
  
  if (width > LARGE_SCREEN_WIDTH) {
    return MAX_CONTENT_WIDTH;
  }
  return width;
};

/**
 * Calculate horizontal padding needed to center content on large screens.
 * 
 * @returns {number}
 */
const getCenteringPadding = () => {
  const { width } = getScreenDimensions();
  
  if (width > LARGE_SCREEN_WIDTH) {
    return (width - MAX_CONTENT_WIDTH) / 2;
  }
  return 0;
};

/**
 * Get responsive font size based on screen width.
 * Scales down for small screens, maintains base size for medium,
 * and caps at MAX_SCALE_FACTOR for large screens.
 * 
 * @param {number} baseFontSize - The base font size
 * @returns {number} - The responsive font size
 */
const getResponsiveFontSize = (baseFontSize) => {
  return moderateScale(baseFontSize, 0.3);
};

// Constants for external use
const RESPONSIVE_CONSTANTS = {
  REFERENCE_WIDTH,
  REFERENCE_HEIGHT,
  SMALL_SCREEN_WIDTH,
  LARGE_SCREEN_WIDTH,
  MAX_CONTENT_WIDTH,
  MAX_SCALE_FACTOR,
};

module.exports = {
  // Scaling functions
  scale,
  verticalScale,
  moderateScale,
  
  // Screen category helpers
  getScreenCategory,
  isSmallScreen,
  isLargeScreen,
  
  // Layout helpers
  getScreenDimensions,
  getMaxContentWidth,
  getCenteringPadding,
  getResponsiveFontSize,
  
  // Constants
  RESPONSIVE_CONSTANTS,
};

// ES Module exports for compatibility
export {
  scale,
  verticalScale,
  moderateScale,
  getScreenCategory,
  isSmallScreen,
  isLargeScreen,
  getScreenDimensions,
  getMaxContentWidth,
  getCenteringPadding,
  getResponsiveFontSize,
  RESPONSIVE_CONSTANTS,
};
