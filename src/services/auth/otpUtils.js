/**
 * OTP Input Utilities for HushRyd Mobile App
 * 
 * Provides helper functions for OTP input handling and validation.
 * Requirements: 2.3, 2.5
 */

/**
 * OTP configuration constants
 */
export const OTP_CONFIG = {
  LENGTH: 6,
  MAX_ATTEMPTS: 3,
  RESEND_COOLDOWN: 30, // seconds
};

/**
 * Advance focus to next OTP input field
 * @param {number} currentPosition - Current input field position (0-5)
 * @param {string} value - Value entered in current field
 * @returns {number} Next position to focus (-1 if should not advance)
 */
export const advanceFocus = (currentPosition, value) => {
  // Only advance if a single digit was entered
  if (!/^\d$/.test(value)) {
    return -1;
  }
  
  // Don't advance if already at last position
  if (currentPosition >= OTP_CONFIG.LENGTH - 1) {
    return -1;
  }
  
  // Advance to next position
  return currentPosition + 1;
};

/**
 * Handle backspace in OTP input - move focus to previous field
 * @param {number} currentPosition - Current input field position (0-5)
 * @param {string} value - Current value in field
 * @returns {number} Previous position to focus (-1 if should not move back)
 */
export const handleBackspace = (currentPosition, value) => {
  // Only move back if current field is empty and not at first position
  if (value === '' && currentPosition > 0) {
    return currentPosition - 1;
  }
  return -1;
};

/**
 * Format OTP error message with remaining attempts
 * @param {number} remainingAttempts - Number of attempts remaining
 * @returns {string} Formatted error message
 */
export const formatOTPError = (remainingAttempts) => {
  if (remainingAttempts <= 0) {
    return 'Too many failed attempts. Please request a new OTP.';
  }
  
  const attemptsAfterThis = remainingAttempts - 1;
  
  if (attemptsAfterThis === 0) {
    return 'Invalid OTP. This is your last attempt.';
  }
  
  if (attemptsAfterThis === 1) {
    return `Invalid OTP. ${attemptsAfterThis} attempt remaining.`;
  }
  
  return `Invalid OTP. ${attemptsAfterThis} attempts remaining.`;
};

/**
 * Validate OTP format
 * @param {string} otp - OTP string to validate
 * @returns {boolean} True if OTP is valid format
 */
export const isValidOTPFormat = (otp) => {
  if (typeof otp !== 'string') return false;
  if (otp.length !== OTP_CONFIG.LENGTH) return false;
  return /^\d+$/.test(otp);
};

/**
 * Parse OTP from clipboard text
 * @param {string} text - Text from clipboard
 * @returns {string|null} Extracted OTP or null if not found
 */
export const parseOTPFromClipboard = (text) => {
  if (!text || typeof text !== 'string') return null;
  
  // Look for 6 consecutive digits
  const match = text.match(/\d{6}/);
  return match ? match[0] : null;
};

/**
 * Split OTP string into array of digits
 * @param {string} otp - OTP string
 * @returns {string[]} Array of digit strings
 */
export const splitOTP = (otp) => {
  if (!otp || typeof otp !== 'string') {
    return Array(OTP_CONFIG.LENGTH).fill('');
  }
  
  const digits = otp.split('').slice(0, OTP_CONFIG.LENGTH);
  
  // Pad with empty strings if needed
  while (digits.length < OTP_CONFIG.LENGTH) {
    digits.push('');
  }
  
  return digits;
};

/**
 * Join OTP digits array into string
 * @param {string[]} digits - Array of digit strings
 * @returns {string} Combined OTP string
 */
export const joinOTP = (digits) => {
  if (!Array.isArray(digits)) return '';
  return digits.join('');
};

/**
 * Check if OTP is complete (all digits filled)
 * @param {string[]} digits - Array of digit strings
 * @returns {boolean} True if all digits are filled
 */
export const isOTPComplete = (digits) => {
  if (!Array.isArray(digits)) return false;
  if (digits.length !== OTP_CONFIG.LENGTH) return false;
  return digits.every(d => /^\d$/.test(d));
};

/**
 * Format phone number for display
 * @param {string} phone - Phone number
 * @returns {string} Masked phone number (e.g., +91 ****1234)
 */
export const maskPhoneNumber = (phone) => {
  if (!phone || phone.length < 4) return phone;
  
  const lastFour = phone.slice(-4);
  const prefix = phone.slice(0, phone.length - 10);
  
  return `${prefix} ****${lastFour}`;
};

/**
 * Format countdown timer for resend OTP
 * @param {number} seconds - Seconds remaining
 * @returns {string} Formatted time string (e.g., "0:30")
 */
export const formatResendTimer = (seconds) => {
  if (seconds <= 0) return '';
  
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

export default {
  OTP_CONFIG,
  advanceFocus,
  handleBackspace,
  formatOTPError,
  isValidOTPFormat,
  parseOTPFromClipboard,
  splitOTP,
  joinOTP,
  isOTPComplete,
  maskPhoneNumber,
  formatResendTimer,
};
