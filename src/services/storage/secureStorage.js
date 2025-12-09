/**
 * Secure Storage Service for HushRyd Mobile App
 * 
 * Provides encrypted storage for sensitive data like authentication tokens.
 * Uses expo-secure-store for encrypted key-value storage.
 * Requirements: 2.4, 13.3
 */

import * as SecureStore from 'expo-secure-store';

// Storage keys
const STORAGE_KEYS = {
  AUTH_TOKEN: 'hushryd_auth_token',
  REFRESH_TOKEN: 'hushryd_refresh_token',
  USER_DATA: 'hushryd_user_data',
  BIOMETRICS_ENABLED: 'hushryd_biometrics_enabled',
  TOKEN_EXPIRY: 'hushryd_token_expiry',
};

/**
 * Store authentication token securely
 * @param {string} token - JWT token to store
 * @returns {Promise<boolean>} Success status
 */
export const storeToken = async (token) => {
  try {
    await SecureStore.setItemAsync(STORAGE_KEYS.AUTH_TOKEN, token);
    return true;
  } catch (error) {
    console.error('Error storing token:', error);
    return false;
  }
};

/**
 * Retrieve stored authentication token
 * @returns {Promise<string|null>} Stored token or null
 */
export const getToken = async () => {
  try {
    return await SecureStore.getItemAsync(STORAGE_KEYS.AUTH_TOKEN);
  } catch (error) {
    console.error('Error retrieving token:', error);
    return null;
  }
};

/**
 * Clear stored authentication token
 * @returns {Promise<boolean>} Success status
 */
export const clearToken = async () => {
  try {
    await SecureStore.deleteItemAsync(STORAGE_KEYS.AUTH_TOKEN);
    return true;
  } catch (error) {
    console.error('Error clearing token:', error);
    return false;
  }
};

/**
 * Store refresh token securely
 * @param {string} token - Refresh token to store
 * @returns {Promise<boolean>} Success status
 */
export const storeRefreshToken = async (token) => {
  try {
    await SecureStore.setItemAsync(STORAGE_KEYS.REFRESH_TOKEN, token);
    return true;
  } catch (error) {
    console.error('Error storing refresh token:', error);
    return false;
  }
};

/**
 * Retrieve stored refresh token
 * @returns {Promise<string|null>} Stored refresh token or null
 */
export const getRefreshToken = async () => {
  try {
    return await SecureStore.getItemAsync(STORAGE_KEYS.REFRESH_TOKEN);
  } catch (error) {
    console.error('Error retrieving refresh token:', error);
    return null;
  }
};

/**
 * Store user data securely
 * @param {Object} userData - User data object to store
 * @returns {Promise<boolean>} Success status
 */
export const storeUserData = async (userData) => {
  try {
    await SecureStore.setItemAsync(
      STORAGE_KEYS.USER_DATA,
      JSON.stringify(userData)
    );
    return true;
  } catch (error) {
    console.error('Error storing user data:', error);
    return false;
  }
};

/**
 * Retrieve stored user data
 * @returns {Promise<Object|null>} Stored user data or null
 */
export const getUserData = async () => {
  try {
    const data = await SecureStore.getItemAsync(STORAGE_KEYS.USER_DATA);
    return data ? JSON.parse(data) : null;
  } catch (error) {
    console.error('Error retrieving user data:', error);
    return null;
  }
};

/**
 * Store token expiry timestamp
 * @param {number} expiresIn - Token expiry time in seconds
 * @returns {Promise<boolean>} Success status
 */
export const storeTokenExpiry = async (expiresIn) => {
  try {
    const expiryTime = Date.now() + expiresIn * 1000;
    await SecureStore.setItemAsync(
      STORAGE_KEYS.TOKEN_EXPIRY,
      expiryTime.toString()
    );
    return true;
  } catch (error) {
    console.error('Error storing token expiry:', error);
    return false;
  }
};

/**
 * Check if token is expired
 * @returns {Promise<boolean>} True if token is expired
 */
export const isTokenExpired = async () => {
  try {
    const expiry = await SecureStore.getItemAsync(STORAGE_KEYS.TOKEN_EXPIRY);
    if (!expiry) return true;
    return Date.now() > parseInt(expiry, 10);
  } catch (error) {
    console.error('Error checking token expiry:', error);
    return true;
  }
};

/**
 * Store biometrics enabled preference
 * @param {boolean} enabled - Whether biometrics is enabled
 * @returns {Promise<boolean>} Success status
 */
export const storeBiometricsEnabled = async (enabled) => {
  try {
    await SecureStore.setItemAsync(
      STORAGE_KEYS.BIOMETRICS_ENABLED,
      enabled.toString()
    );
    return true;
  } catch (error) {
    console.error('Error storing biometrics preference:', error);
    return false;
  }
};

/**
 * Check if biometrics is enabled
 * @returns {Promise<boolean>} Whether biometrics is enabled
 */
export const isBiometricsEnabled = async () => {
  try {
    const enabled = await SecureStore.getItemAsync(STORAGE_KEYS.BIOMETRICS_ENABLED);
    return enabled === 'true';
  } catch (error) {
    console.error('Error checking biometrics preference:', error);
    return false;
  }
};

/**
 * Clear all stored credentials and user data
 * @returns {Promise<boolean>} Success status
 */
export const clearAllCredentials = async () => {
  try {
    await Promise.all([
      SecureStore.deleteItemAsync(STORAGE_KEYS.AUTH_TOKEN),
      SecureStore.deleteItemAsync(STORAGE_KEYS.REFRESH_TOKEN),
      SecureStore.deleteItemAsync(STORAGE_KEYS.USER_DATA),
      SecureStore.deleteItemAsync(STORAGE_KEYS.TOKEN_EXPIRY),
    ]);
    return true;
  } catch (error) {
    console.error('Error clearing credentials:', error);
    return false;
  }
};

export default {
  storeToken,
  getToken,
  clearToken,
  storeRefreshToken,
  getRefreshToken,
  storeUserData,
  getUserData,
  storeTokenExpiry,
  isTokenExpired,
  storeBiometricsEnabled,
  isBiometricsEnabled,
  clearAllCredentials,
  STORAGE_KEYS,
};
