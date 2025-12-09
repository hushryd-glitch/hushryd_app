/**
 * Upload Utilities for HushRyd Mobile App
 * 
 * Pure utility functions for upload operations without Expo dependencies.
 * Requirements: 4.4
 */

/**
 * Calculate upload progress percentage
 * @param {number} loaded - Bytes loaded
 * @param {number} total - Total bytes
 * @returns {number} Progress percentage (0-100)
 */
const calculateProgress = (loaded, total) => {
  if (total === 0) return 0;
  const progress = Math.round((loaded / total) * 100);
  return Math.min(100, Math.max(0, progress));
};

module.exports = {
  calculateProgress,
};
