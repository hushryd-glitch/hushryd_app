/**
 * App State Security Service for HushRyd Mobile App
 * 
 * Handles clearing sensitive data from memory when app goes to background.
 * Requirements: 13.4
 */

import { AppState } from 'react-native';

/**
 * @typedef {Object} SensitiveDataStore
 * @property {Map} data - Map of sensitive data keys to values
 * @property {Function} clear - Function to clear all sensitive data
 */

// In-memory store for sensitive data that should be cleared on background
const sensitiveDataStore = new Map();

// Registered cleanup callbacks
const cleanupCallbacks = new Set();

// Current app state
let currentAppState = AppState.currentState;

// Subscription reference
let appStateSubscription = null;

/**
 * Store sensitive data that should be cleared when app goes to background
 * @param {string} key - Unique key for the data
 * @param {*} value - The sensitive data to store
 */
export const storeSensitiveData = (key, value) => {
  sensitiveDataStore.set(key, value);
};

/**
 * Retrieve sensitive data
 * @param {string} key - Key of the data to retrieve
 * @returns {*} The stored data or undefined
 */
export const getSensitiveData = (key) => {
  return sensitiveDataStore.get(key);
};

/**
 * Remove specific sensitive data
 * @param {string} key - Key of the data to remove
 */
export const removeSensitiveData = (key) => {
  sensitiveDataStore.delete(key);
};

/**
 * Clear all sensitive data from memory
 */
export const clearAllSensitiveData = () => {
  // Clear the in-memory store
  sensitiveDataStore.clear();
  
  // Execute all registered cleanup callbacks
  cleanupCallbacks.forEach((callback) => {
    try {
      callback();
    } catch (error) {
      console.error('Error executing cleanup callback:', error);
    }
  });
};

/**
 * Register a cleanup callback to be called when app goes to background
 * @param {Function} callback - Cleanup function to execute
 * @returns {Function} Unregister function
 */
export const registerCleanupCallback = (callback) => {
  cleanupCallbacks.add(callback);
  
  // Return unregister function
  return () => {
    cleanupCallbacks.delete(callback);
  };
};

/**
 * Handle app state change
 * @param {string} nextAppState - The new app state
 */
const handleAppStateChange = (nextAppState) => {
  // App is going to background or becoming inactive
  if (
    currentAppState === 'active' &&
    (nextAppState === 'background' || nextAppState === 'inactive')
  ) {
    clearAllSensitiveData();
  }
  
  currentAppState = nextAppState;
};

/**
 * Initialize app state listener for security
 * Should be called once when app starts
 * @returns {Function} Cleanup function to remove listener
 */
export const initializeAppStateListener = () => {
  // Remove existing subscription if any
  if (appStateSubscription) {
    appStateSubscription.remove();
  }
  
  // Subscribe to app state changes
  appStateSubscription = AppState.addEventListener('change', handleAppStateChange);
  
  // Return cleanup function
  return () => {
    if (appStateSubscription) {
      appStateSubscription.remove();
      appStateSubscription = null;
    }
  };
};

/**
 * Check if app is currently in foreground
 * @returns {boolean}
 */
export const isAppInForeground = () => {
  return currentAppState === 'active';
};

/**
 * Get current app state
 * @returns {string}
 */
export const getCurrentAppState = () => {
  return currentAppState;
};

/**
 * Get count of stored sensitive data items
 * @returns {number}
 */
export const getSensitiveDataCount = () => {
  return sensitiveDataStore.size;
};

/**
 * Check if sensitive data exists for a key
 * @param {string} key - Key to check
 * @returns {boolean}
 */
export const hasSensitiveData = (key) => {
  return sensitiveDataStore.has(key);
};

export default {
  storeSensitiveData,
  getSensitiveData,
  removeSensitiveData,
  clearAllSensitiveData,
  registerCleanupCallback,
  initializeAppStateListener,
  isAppInForeground,
  getCurrentAppState,
  getSensitiveDataCount,
  hasSensitiveData,
};
