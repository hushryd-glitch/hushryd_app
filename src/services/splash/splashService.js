/**
 * Splash Screen Service
 * 
 * Handles splash screen visibility and critical data loading during app startup.
 * Requirements: 12.1
 */

import * as SplashScreen from 'expo-splash-screen';
import { getStoredToken, isAuthenticated } from '../auth/authService';
import { getCachedBookings } from '../storage/offlineService';

// Keep the splash screen visible while we fetch resources
SplashScreen.preventAutoHideAsync().catch(() => {
  // Ignore errors - splash screen might already be hidden
});

/**
 * @typedef {Object} AppInitData
 * @property {boolean} isAuthenticated - Whether user is authenticated
 * @property {string|null} token - Stored auth token
 * @property {Array} cachedBookings - Cached bookings for offline access
 * @property {boolean} hasCompletedOnboarding - Whether user has completed onboarding
 */

/**
 * Load critical data during splash screen
 * This function loads essential data needed for the app to function
 * @returns {Promise<AppInitData>} Initial app data
 */
export async function loadCriticalData() {
  try {
    // Load data in parallel for faster startup
    const [token, authenticated, bookings] = await Promise.all([
      getStoredToken().catch(() => null),
      isAuthenticated().catch(() => false),
      getCachedBookings().catch(() => []),
    ]);

    return {
      isAuthenticated: authenticated,
      token,
      cachedBookings: bookings,
      hasCompletedOnboarding: !!token, // Simple check - user has logged in before
    };
  } catch (error) {
    console.warn('Error loading critical data:', error);
    return {
      isAuthenticated: false,
      token: null,
      cachedBookings: [],
      hasCompletedOnboarding: false,
    };
  }
}

/**
 * Hide the splash screen
 * Call this after critical data is loaded and the app is ready to render
 * @returns {Promise<void>}
 */
export async function hideSplashScreen() {
  try {
    await SplashScreen.hideAsync();
  } catch (error) {
    // Ignore errors - splash screen might already be hidden
    console.warn('Error hiding splash screen:', error);
  }
}

/**
 * Initialize app with splash screen handling
 * Loads critical data and hides splash screen when ready
 * @param {Function} onReady - Callback when app is ready
 * @returns {Promise<AppInitData>}
 */
export async function initializeApp(onReady) {
  try {
    // Load critical data
    const initData = await loadCriticalData();
    
    // Call ready callback if provided
    if (onReady) {
      onReady(initData);
    }
    
    // Hide splash screen after a minimum display time (for branding)
    // This ensures the splash is visible for at least 500ms
    await new Promise(resolve => setTimeout(resolve, 500));
    await hideSplashScreen();
    
    return initData;
  } catch (error) {
    console.error('Error initializing app:', error);
    // Always hide splash screen even on error
    await hideSplashScreen();
    throw error;
  }
}

export default {
  loadCriticalData,
  hideSplashScreen,
  initializeApp,
};
