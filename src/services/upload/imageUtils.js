/**
 * Image Utilities for HushRyd Mobile App
 * 
 * Provides image compression and manipulation functions.
 * Requirements: 9.4
 */

/**
 * @typedef {Object} ImageAsset
 * @property {string} uri - Local file URI
 * @property {number} [width] - Image width
 * @property {number} [height] - Image height
 * @property {string} [type] - MIME type
 * @property {string} [fileName] - File name
 * @property {number} [fileSize] - File size in bytes
 */

/**
 * @typedef {Object} CompressedImage
 * @property {string} uri - Compressed image URI
 * @property {number} width - Compressed width
 * @property {number} height - Compressed height
 * @property {string} type - MIME type
 * @property {string} fileName - File name
 * @property {number} [fileSize] - Estimated file size
 * @property {boolean} compressed - Whether compression was applied
 */

/**
 * Calculate new dimensions while maintaining aspect ratio
 * @param {number} width - Original width
 * @param {number} height - Original height
 * @param {number} maxWidth - Maximum width
 * @param {number} maxHeight - Maximum height
 * @returns {{width: number, height: number, compressed: boolean}}
 */
export const calculateDimensions = (width, height, maxWidth = 800, maxHeight = 800) => {
  if (width <= maxWidth && height <= maxHeight) {
    return { width, height, compressed: false };
  }

  const aspectRatio = width / height;
  let newWidth, newHeight;

  if (width > height) {
    newWidth = Math.min(width, maxWidth);
    newHeight = Math.round(newWidth / aspectRatio);
    if (newHeight > maxHeight) {
      newHeight = maxHeight;
      newWidth = Math.round(newHeight * aspectRatio);
    }
  } else {
    newHeight = Math.min(height, maxHeight);
    newWidth = Math.round(newHeight * aspectRatio);
    if (newWidth > maxWidth) {
      newWidth = maxWidth;
      newHeight = Math.round(newWidth / aspectRatio);
    }
  }

  return { width: newWidth, height: newHeight, compressed: true };
};

/**
 * Estimate file size based on dimensions and quality
 * @param {number} width - Image width
 * @param {number} height - Image height
 * @param {number} quality - JPEG quality (0-1)
 * @returns {number} - Estimated file size in bytes
 */
export const estimateFileSize = (width, height, quality = 0.8) => {
  // Rough estimate: ~3 bytes per pixel at quality 0.8, compressed by JPEG
  const pixels = width * height;
  return Math.round(pixels * 3 * quality * 0.1);
};

/**
 * Compress image to specified maximum dimensions
 * Uses expo-image-manipulator if available, otherwise returns original
 * @param {ImageAsset} image - Image to compress
 * @param {number} [maxWidth=800] - Maximum width
 * @param {number} [maxHeight=800] - Maximum height
 * @param {number} [quality=0.8] - JPEG quality (0-1)
 * @returns {Promise<CompressedImage>}
 * 
 * Requirements: 9.4
 */
export const compressImage = async (image, maxWidth = 800, maxHeight = 800, quality = 0.8) => {
  if (!image || !image.uri) {
    throw new Error('Invalid image');
  }

  const originalWidth = image.width || 0;
  const originalHeight = image.height || 0;

  // If dimensions are unknown or already within limits, return as-is
  if (!originalWidth || !originalHeight) {
    return {
      uri: image.uri,
      width: originalWidth,
      height: originalHeight,
      type: image.type || 'image/jpeg',
      fileName: image.fileName || `image_${Date.now()}.jpg`,
      compressed: false,
    };
  }

  const { width: newWidth, height: newHeight, compressed } = calculateDimensions(
    originalWidth,
    originalHeight,
    maxWidth,
    maxHeight
  );

  // If no compression needed, return original
  if (!compressed) {
    return {
      uri: image.uri,
      width: originalWidth,
      height: originalHeight,
      type: image.type || 'image/jpeg',
      fileName: image.fileName || `image_${Date.now()}.jpg`,
      fileSize: image.fileSize,
      compressed: false,
    };
  }

  try {
    // Try to use expo-image-manipulator for actual compression
    const ImageManipulator = require('expo-image-manipulator');
    
    const result = await ImageManipulator.manipulateAsync(
      image.uri,
      [{ resize: { width: newWidth, height: newHeight } }],
      { compress: quality, format: ImageManipulator.SaveFormat.JPEG }
    );

    return {
      uri: result.uri,
      width: result.width,
      height: result.height,
      type: 'image/jpeg',
      fileName: image.fileName?.replace(/\.[^.]+$/, '.jpg') || `compressed_${Date.now()}.jpg`,
      fileSize: estimateFileSize(result.width, result.height, quality),
      compressed: true,
    };
  } catch (error) {
    // If expo-image-manipulator is not available, return original with metadata
    console.warn('Image compression not available:', error.message);
    return {
      uri: image.uri,
      width: originalWidth,
      height: originalHeight,
      type: image.type || 'image/jpeg',
      fileName: image.fileName || `image_${Date.now()}.jpg`,
      fileSize: image.fileSize,
      compressed: false,
    };
  }
};

/**
 * Validate image dimensions
 * @param {ImageAsset} image - Image to validate
 * @param {number} [minWidth=100] - Minimum width
 * @param {number} [minHeight=100] - Minimum height
 * @param {number} [maxWidth=4000] - Maximum width
 * @param {number} [maxHeight=4000] - Maximum height
 * @returns {{valid: boolean, error?: string}}
 */
export const validateImageDimensions = (image, minWidth = 100, minHeight = 100, maxWidth = 4000, maxHeight = 4000) => {
  if (!image) {
    return { valid: false, error: 'No image provided' };
  }

  const { width, height } = image;

  if (!width || !height) {
    return { valid: true }; // Can't validate without dimensions
  }

  if (width < minWidth || height < minHeight) {
    return { valid: false, error: `Image too small. Minimum size is ${minWidth}x${minHeight}` };
  }

  if (width > maxWidth || height > maxHeight) {
    return { valid: false, error: `Image too large. Maximum size is ${maxWidth}x${maxHeight}` };
  }

  return { valid: true };
};

/**
 * Get image aspect ratio
 * @param {number} width - Image width
 * @param {number} height - Image height
 * @returns {number} - Aspect ratio (width/height)
 */
export const getAspectRatio = (width, height) => {
  if (!height || height === 0) return 1;
  return width / height;
};

export default {
  calculateDimensions,
  estimateFileSize,
  compressImage,
  validateImageDimensions,
  getAspectRatio,
};
