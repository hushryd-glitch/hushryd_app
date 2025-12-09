/**
 * Authentication Service for HushRyd Mobile App
 * 
 * Handles OTP-based authentication, session management, and biometric auth.
 * Requirements: 2.1, 2.4, 2.6, 2.7
 */

import * as LocalAuthentication from 'expo-local-authentication';
import api from '../api';
import secureStorage from '../storage/secureStorage';

/**
 * @typedef {Object} OTPResponse
 * @property {boolean} success
 * @property {string} message
 * @property {string} expiresAt
 */

/**
 * @typedef {Object} AuthResponse
 * @property {boolean} success
 * @property {string} [token]
 * @property {number} [expiresIn]
 * @property {Object} [user]
 * @property {boolean} [isNewUser]
 * @property {string} [redirectTo]
 * @property {string} [error]
 * @property {string} [errorCode]
 */

/**
 * @typedef {Object} User
 * @property {string} id
 * @property {string} [phone]
 * @property {string} [email]
 * @property {string} [name]
 * @property {'passenger'|'driver'|'admin'} role
 */

// Session expiry navigation callback - will be set by the app
let sessionExpiryNavigationCallback = null;

/**
 * Set the navigation callback for session expiry
 * @param {Function} callback - Function to navigate to login
 */
export const setSessionExpiryNavigation = (callback) => {
  sessionExpiryNavigationCallback = callback;
  // Also set it on the API client
  api.setSessionExpiryCallback(callback);
};

/**
 * Clear credentials and handle redirect (called on session expiry)
 * @returns {Promise<void>}
 */
const clearCredentialsAndRedirect = async () => {
  await secureStorage.clearAllCredentials();
  // Trigger navigation callback if set
  if (sessionExpiryNavigationCallback) {
    sessionExpiryNavigationCallback();
  }
};

// Initialize API client with token handlers
const initializeTokenHandlers = () => {
  api.setTokenHandlers(
    secureStorage.getToken,
    clearCredentialsAndRedirect
  );
};

// Call initialization
initializeTokenHandlers();

/**
 * Request OTP for authentication
 * @param {string} identifier - Phone number or email
 * @param {'phone'|'email'} type - Identifier type
 * @returns {Promise<OTPResponse>}
 */
export const requestOTP = async (identifier, type = 'phone') => {
  const response = await api.post('/auth/request-otp', {
    identifier,
    type,
  });

  if (response.success) {
    // Log dev OTP if available (for testing only)
    if (response.data?.devOtp) {
      console.log(`[DEV] Your OTP is: ${response.data.devOtp}`);
    }
    
    return {
      success: true,
      message: response.data?.message || 'OTP sent successfully',
      expiresAt: response.data?.expiresAt || '',
      // Include dev OTP for testing (only available in non-production)
      devOtp: response.data?.devOtp || null,
    };
  }

  return {
    success: false,
    message: response.error || 'Failed to send OTP',
    expiresAt: '',
    devOtp: null,
  };
};

/**
 * Verify OTP and authenticate user
 * @param {string} identifier - Phone number or email
 * @param {'phone'|'email'} type - Identifier type
 * @param {string} otp - OTP code
 * @param {'passenger'|'driver'} mode - User role mode (default: passenger)
 * @returns {Promise<AuthResponse>}
 */
export const verifyOTP = async (identifier, type, otp, mode = 'passenger') => {
  const response = await api.post('/auth/verify-otp', {
    identifier,
    type,
    otp,
    mode,
  });

  if (response.success && response.data?.token) {
    // Store token and user data
    await secureStorage.storeToken(response.data.token);
    
    if (response.data.expiresIn) {
      await secureStorage.storeTokenExpiry(response.data.expiresIn);
    }
    
    if (response.data.user) {
      await secureStorage.storeUserData(response.data.user);
    }

    return {
      success: true,
      token: response.data.token,
      expiresIn: response.data.expiresIn,
      user: response.data.user,
      isNewUser: response.data.isNewUser || false,
      redirectTo: response.data.redirectTo,
    };
  }

  return {
    success: false,
    error: response.error || 'Invalid OTP',
    errorCode: response.code,
  };
};

/**
 * Logout user and clear all credentials
 * @returns {Promise<void>}
 */
export const logout = async () => {
  try {
    // Call backend logout endpoint to invalidate token
    await api.post('/auth/logout');
  } catch (error) {
    // Continue with local logout even if API call fails
    console.warn('Logout API call failed:', error);
  }
  
  // Clear all stored credentials
  await secureStorage.clearAllCredentials();
};

/**
 * Get stored authentication token
 * @returns {Promise<string|null>}
 */
export const getStoredToken = async () => {
  return secureStorage.getToken();
};

/**
 * Check if user is authenticated
 * @returns {Promise<boolean>}
 */
export const isAuthenticated = async () => {
  const token = await secureStorage.getToken();
  if (!token) return false;
  
  const isExpired = await secureStorage.isTokenExpired();
  return !isExpired;
};

/**
 * Get current user data from storage
 * @returns {Promise<User|null>}
 */
export const getCurrentUser = async () => {
  return secureStorage.getUserData();
};

/**
 * Restore session on app restart
 * @returns {Promise<{authenticated: boolean, user: User|null}>}
 */
export const restoreSession = async () => {
  const authenticated = await isAuthenticated();
  
  if (!authenticated) {
    return { authenticated: false, user: null };
  }
  
  const user = await secureStorage.getUserData();
  return { authenticated: true, user };
};

/**
 * Refresh authentication token
 * @returns {Promise<boolean>} Success status
 */
export const refreshToken = async () => {
  const refreshToken = await secureStorage.getRefreshToken();
  if (!refreshToken) return false;

  const response = await api.post('/auth/refresh-token', {
    refreshToken,
  });

  if (response.success && response.data?.token) {
    await secureStorage.storeToken(response.data.token);
    if (response.data.expiresIn) {
      await secureStorage.storeTokenExpiry(response.data.expiresIn);
    }
    return true;
  }

  return false;
};

/**
 * Check if device supports biometric authentication
 * @returns {Promise<{supported: boolean, types: number[]}>}
 */
export const checkBiometricSupport = async () => {
  try {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    if (!hasHardware) {
      return { supported: false, types: [] };
    }

    const isEnrolled = await LocalAuthentication.isEnrolledAsync();
    if (!isEnrolled) {
      return { supported: false, types: [] };
    }

    const supportedTypes = await LocalAuthentication.supportedAuthenticationTypesAsync();
    return { supported: true, types: supportedTypes };
  } catch (error) {
    console.error('Error checking biometric support:', error);
    return { supported: false, types: [] };
  }
};

/**
 * Enable biometric authentication for the user
 * @returns {Promise<boolean>} Success status
 */
export const enableBiometrics = async () => {
  try {
    const { supported } = await checkBiometricSupport();
    if (!supported) {
      return false;
    }

    // Verify biometrics before enabling
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Verify your identity to enable biometric login',
      cancelLabel: 'Cancel',
      disableDeviceFallback: false,
    });

    if (result.success) {
      await secureStorage.storeBiometricsEnabled(true);
      return true;
    }

    return false;
  } catch (error) {
    console.error('Error enabling biometrics:', error);
    return false;
  }
};

/**
 * Disable biometric authentication
 * @returns {Promise<boolean>} Success status
 */
export const disableBiometrics = async () => {
  try {
    await secureStorage.storeBiometricsEnabled(false);
    return true;
  } catch (error) {
    console.error('Error disabling biometrics:', error);
    return false;
  }
};

/**
 * Authenticate user with biometrics
 * @returns {Promise<AuthResponse>}
 */
export const authenticateWithBiometrics = async () => {
  try {
    // Check if biometrics is enabled for this user
    const biometricsEnabled = await secureStorage.isBiometricsEnabled();
    if (!biometricsEnabled) {
      return {
        success: false,
        error: 'Biometric authentication is not enabled',
        errorCode: 'BIOMETRICS_NOT_ENABLED',
      };
    }

    // Check if we have a stored token
    const token = await secureStorage.getToken();
    if (!token) {
      return {
        success: false,
        error: 'No stored session found',
        errorCode: 'NO_SESSION',
      };
    }

    // Perform biometric authentication
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Login with biometrics',
      cancelLabel: 'Use OTP instead',
      disableDeviceFallback: false,
    });

    if (result.success) {
      // Verify token is still valid
      const isExpired = await secureStorage.isTokenExpired();
      if (isExpired) {
        // Try to refresh the token
        const refreshed = await refreshToken();
        if (!refreshed) {
          return {
            success: false,
            error: 'Session expired. Please login again.',
            errorCode: 'SESSION_EXPIRED',
          };
        }
      }

      const user = await secureStorage.getUserData();
      return {
        success: true,
        token: await secureStorage.getToken(),
        user,
      };
    }

    return {
      success: false,
      error: result.error || 'Biometric authentication failed',
      errorCode: 'BIOMETRICS_FAILED',
    };
  } catch (error) {
    console.error('Error authenticating with biometrics:', error);
    return {
      success: false,
      error: 'Biometric authentication error',
      errorCode: 'BIOMETRICS_ERROR',
    };
  }
};

/**
 * Check if biometrics is enabled for current user
 * @returns {Promise<boolean>}
 */
export const isBiometricsEnabled = async () => {
  return secureStorage.isBiometricsEnabled();
};

export default {
  requestOTP,
  verifyOTP,
  logout,
  getStoredToken,
  isAuthenticated,
  getCurrentUser,
  restoreSession,
  refreshToken,
  checkBiometricSupport,
  enableBiometrics,
  disableBiometrics,
  authenticateWithBiometrics,
  isBiometricsEnabled,
  setSessionExpiryNavigation,
};
