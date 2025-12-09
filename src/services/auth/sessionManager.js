/**
 * Session Manager for HushRyd Mobile App
 * 
 * Handles session expiry detection, credential clearing, and navigation to login.
 * Requirements: 13.5
 */

import secureStorage from '../storage/secureStorage';

/**
 * @typedef {Object} SessionExpiryResult
 * @property {boolean} expired - Whether the session was expired
 * @property {boolean} cleared - Whether credentials were cleared
 * @property {string} redirectPath - Path to redirect to
 */

// Session expiry callback - will be set by the app
let onSessionExpiry = null;

// Flag to prevent multiple simultaneous expiry handling
let isHandlingExpiry = false;

/**
 * Set the session expiry callback
 * @param {Function} callback - Function to call when session expires
 */
export const setSessionExpiryCallback = (callback) => {
  onSessionExpiry = callback;
};

/**
 * Check if a response indicates session expiry
 * @param {number} statusCode - HTTP status code
 * @param {Object} responseData - Response data
 * @returns {boolean}
 */
export const isSessionExpired = (statusCode, responseData = {}) => {
  // 401 Unauthorized indicates session expiry
  if (statusCode === 401) {
    return true;
  }
  
  // Check for specific error codes that indicate session expiry
  const expiryErrorCodes = [
    'TOKEN_EXPIRED',
    'SESSION_EXPIRED',
    'INVALID_TOKEN',
    'AUTH_REQUIRED',
  ];
  
  if (responseData.code && expiryErrorCodes.includes(responseData.code)) {
    return true;
  }
  
  return false;
};

/**
 * Handle session expiry - clear credentials and trigger redirect
 * @returns {Promise<SessionExpiryResult>}
 */
export const handleSessionExpiry = async () => {
  // Prevent multiple simultaneous handling
  if (isHandlingExpiry) {
    return { expired: true, cleared: false, redirectPath: '/(auth)/login' };
  }
  
  isHandlingExpiry = true;
  
  try {
    // Clear all stored credentials
    const cleared = await secureStorage.clearAllCredentials();
    
    // Trigger the expiry callback if set
    if (onSessionExpiry) {
      onSessionExpiry();
    }
    
    return {
      expired: true,
      cleared,
      redirectPath: '/(auth)/login',
    };
  } catch (error) {
    console.error('Error handling session expiry:', error);
    return {
      expired: true,
      cleared: false,
      redirectPath: '/(auth)/login',
    };
  } finally {
    // Reset flag after a short delay to allow for navigation
    setTimeout(() => {
      isHandlingExpiry = false;
    }, 1000);
  }
};

/**
 * Check if currently handling session expiry
 * @returns {boolean}
 */
export const isCurrentlyHandlingExpiry = () => {
  return isHandlingExpiry;
};

/**
 * Reset the expiry handling flag (for testing)
 */
export const resetExpiryHandling = () => {
  isHandlingExpiry = false;
};

/**
 * Create an API interceptor handler for session expiry
 * @returns {Function} Interceptor function
 */
export const createSessionExpiryInterceptor = () => {
  return async (error) => {
    const statusCode = error.response?.status;
    const responseData = error.response?.data;
    
    if (isSessionExpired(statusCode, responseData)) {
      await handleSessionExpiry();
    }
    
    return Promise.reject(error);
  };
};

export default {
  setSessionExpiryCallback,
  isSessionExpired,
  handleSessionExpiry,
  isCurrentlyHandlingExpiry,
  resetExpiryHandling,
  createSessionExpiryInterceptor,
};
