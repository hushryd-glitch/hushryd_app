/**
 * Onboarding Service for HushRyd Mobile App
 * 
 * Manages onboarding state persistence using AsyncStorage.
 * Tracks whether users have completed the onboarding flow.
 * Requirements: 1.6
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

// Storage key for onboarding completion state
export const ONBOARDING_STORAGE_KEY = 'hushryd_onboarding_completed';

/**
 * Check if user has completed onboarding
 * @returns {Promise<boolean>} True if onboarding has been completed
 */
export const hasCompletedOnboarding = async () => {
  try {
    const value = await AsyncStorage.getItem(ONBOARDING_STORAGE_KEY);
    return value === 'true';
  } catch (error) {
    console.error('Error checking onboarding status:', error);
    return false;
  }
};

/**
 * Mark onboarding as completed
 * Persists completion state to AsyncStorage
 * @returns {Promise<boolean>} Success status
 */
export const completeOnboarding = async () => {
  try {
    await AsyncStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');
    return true;
  } catch (error) {
    console.error('Error completing onboarding:', error);
    return false;
  }
};

/**
 * Reset onboarding state (for testing or re-onboarding)
 * @returns {Promise<boolean>} Success status
 */
export const resetOnboarding = async () => {
  try {
    await AsyncStorage.removeItem(ONBOARDING_STORAGE_KEY);
    return true;
  } catch (error) {
    console.error('Error resetting onboarding:', error);
    return false;
  }
};

export default {
  hasCompletedOnboarding,
  completeOnboarding,
  resetOnboarding,
  ONBOARDING_STORAGE_KEY,
};
