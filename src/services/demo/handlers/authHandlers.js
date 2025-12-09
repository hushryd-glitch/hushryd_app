/**
 * Mock Auth Handlers for Demo Mode
 * 
 * Handles authentication flows in demo mode including OTP request,
 * verification, and logout.
 * Requirements: 6.1, 6.2, 6.3, 6.4
 */

import { getDemoRole } from '../demoConfig';
import demoStateManager from '../demoStateManager';
import { getDemoUser } from '../mockData/userGenerator';
import { mockSuccess, mockError, registerPostHandler } from '../mockApiInterceptor';
import { 
  ERROR_PHONE_NUMBERS, 
  isNetworkErrorPhone, 
  isInvalidOtpPhone,
  ERROR_RESPONSES 
} from '../errorScenarios';

// Store OTPs for verification
const otpStore = new Map();

/**
 * Generate a 6-digit OTP
 * @returns {string} 6-digit OTP string
 */
export const generateOTP = () => {
  return String(Math.floor(100000 + Math.random() * 900000));
};

/**
 * Normalize phone number for comparison
 * Removes spaces, dashes, and ensures consistent format
 * @param {string} phone - Phone number to normalize
 * @returns {string} Normalized phone number
 */
export const normalizePhone = (phone) => {
  if (!phone) return '';
  // Remove all non-digit characters except leading +
  let normalized = phone.replace(/[^\d+]/g, '');
  // Ensure +91 prefix for Indian numbers
  if (normalized.length === 10) {
    normalized = '+91' + normalized;
  } else if (normalized.startsWith('91') && normalized.length === 12) {
    normalized = '+' + normalized;
  }
  return normalized;
};

/**
 * Validate phone number format
 * Accepts any phone number with 10+ digits
 * @param {string} phone - Phone number to validate
 * @returns {boolean} Whether phone is valid
 */
export const isValidPhone = (phone) => {
  if (!phone) return false;
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 10;
};


/**
 * Handle OTP request
 * Returns OTP directly in response for demo mode
 * @param {string} url - Request URL
 * @param {Object} data - Request data with phone
 * @returns {Object} Mock response with devOtp
 */
export const handleOTPRequest = async (url, data) => {
  const { phone } = data;
  
  // Validate phone format
  if (!isValidPhone(phone)) {
    return mockError('Invalid phone number format', 'INVALID_PHONE');
  }
  
  const normalizedPhone = normalizePhone(phone);
  
  // Check for error trigger phone numbers
  if (isNetworkErrorPhone(normalizedPhone)) {
    return mockError(ERROR_RESPONSES.NETWORK_ERROR.error, ERROR_RESPONSES.NETWORK_ERROR.code);
  }
  
  // Generate and store OTP
  const otp = generateOTP();
  otpStore.set(normalizedPhone, {
    otp,
    createdAt: Date.now(),
    attempts: 0,
  });
  
  return mockSuccess({
    message: 'OTP sent successfully',
    devOtp: otp, // Return OTP directly for demo mode
    phone: normalizedPhone,
  });
};

/**
 * Handle OTP verification
 * Creates demo session on successful verification
 * @param {string} url - Request URL
 * @param {Object} data - Request data with phone and otp
 * @returns {Object} Mock response with token and user
 */
export const handleOTPVerification = async (url, data) => {
  const { phone, otp } = data;
  
  if (!phone || !otp) {
    return mockError('Phone and OTP are required', 'MISSING_FIELDS');
  }
  
  const normalizedPhone = normalizePhone(phone);
  
  // Check for error trigger phone numbers
  if (isInvalidOtpPhone(normalizedPhone)) {
    return mockError(ERROR_RESPONSES.INVALID_OTP.error, ERROR_RESPONSES.INVALID_OTP.code);
  }
  
  // Get stored OTP
  const storedData = otpStore.get(normalizedPhone);
  
  if (!storedData) {
    return mockError('OTP expired or not requested', 'OTP_NOT_FOUND');
  }
  
  // Check OTP expiry (5 minutes)
  const OTP_EXPIRY_MS = 5 * 60 * 1000;
  if (Date.now() - storedData.createdAt > OTP_EXPIRY_MS) {
    otpStore.delete(normalizedPhone);
    return mockError('OTP has expired', 'OTP_EXPIRED');
  }
  
  // Verify OTP
  if (storedData.otp !== otp) {
    storedData.attempts += 1;
    if (storedData.attempts >= 3) {
      otpStore.delete(normalizedPhone);
      return mockError('Too many failed attempts', 'MAX_ATTEMPTS');
    }
    return mockError('Invalid OTP. Please try again.', 'INVALID_OTP');
  }
  
  // OTP verified - create session
  otpStore.delete(normalizedPhone);
  
  // Get demo user based on role
  const role = await getDemoRole() || 'passenger';
  const user = getDemoUser(role);
  user.phone = normalizedPhone;
  
  // Set current user in state manager
  demoStateManager.setCurrentUser(user);
  
  // Generate demo token
  const token = `demo-token-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  
  return mockSuccess({
    message: 'Login successful',
    token,
    user,
  });
};

/**
 * Handle logout
 * Clears demo session
 * @param {string} url - Request URL
 * @param {Object} data - Request data
 * @returns {Object} Mock response
 */
export const handleLogout = async (url, data) => {
  // Clear current user from state manager
  demoStateManager.clearCurrentUser();
  
  return mockSuccess({
    message: 'Logged out successfully',
  });
};

/**
 * Handle get current user
 * Returns current demo user
 * @param {string} url - Request URL
 * @param {Object} params - Query params
 * @returns {Object} Mock response with user
 */
export const handleGetCurrentUser = async (url, params) => {
  const user = demoStateManager.getCurrentUser();
  
  if (!user) {
    return mockError('Not authenticated', 'AUTH_REQUIRED');
  }
  
  return mockSuccess({ user });
};

/**
 * Register all auth handlers with the interceptor
 */
export const registerAuthHandlers = () => {
  // Register with /api/ prefix to match actual API calls
  registerPostHandler('/api/auth/request-otp', handleOTPRequest);
  registerPostHandler('/api/auth/otp/request', handleOTPRequest);
  registerPostHandler('/api/auth/verify-otp', handleOTPVerification);
  registerPostHandler('/api/auth/otp/verify', handleOTPVerification);
  registerPostHandler('/api/auth/logout', handleLogout);
  
  // Also register without /api/ prefix for backward compatibility
  registerPostHandler('/auth/request-otp', handleOTPRequest);
  registerPostHandler('/auth/otp/request', handleOTPRequest);
  registerPostHandler('/auth/verify-otp', handleOTPVerification);
  registerPostHandler('/auth/otp/verify', handleOTPVerification);
  registerPostHandler('/auth/logout', handleLogout);
};

/**
 * Clear OTP store (for testing)
 */
export const clearOTPStore = () => {
  otpStore.clear();
};

/**
 * Get OTP for a phone (for testing)
 * @param {string} phone - Phone number
 * @returns {string|null} OTP or null
 */
export const getStoredOTP = (phone) => {
  const normalizedPhone = normalizePhone(phone);
  const data = otpStore.get(normalizedPhone);
  return data ? data.otp : null;
};

export default {
  handleOTPRequest,
  handleOTPVerification,
  handleLogout,
  handleGetCurrentUser,
  registerAuthHandlers,
  generateOTP,
  normalizePhone,
  isValidPhone,
  clearOTPStore,
  getStoredOTP,
  ERROR_PHONE_NUMBERS,
};
