/**
 * Validation Utilities for HushRyd Mobile App
 * 
 * Provides validation functions for user input including phone numbers.
 * Requirements: 2.1
 */

/**
 * Validate Indian phone number format
 * 
 * Validates that the phone number is exactly 10 digits (Indian format).
 * Does not include country code - expects raw 10-digit number.
 * 
 * @param {string} phoneNumber - Phone number to validate (without country code)
 * @returns {boolean} True if valid 10-digit Indian phone number, false otherwise
 * 
 * @example
 * validatePhoneNumber('9876543210') // true
 * validatePhoneNumber('1234567890') // true
 * validatePhoneNumber('123456789')  // false (9 digits)
 * validatePhoneNumber('12345678901') // false (11 digits)
 * validatePhoneNumber('abcdefghij') // false (non-numeric)
 * validatePhoneNumber('')           // false (empty)
 * validatePhoneNumber(null)         // false (null)
 */
const validatePhoneNumber = (phoneNumber) => {
  // Handle null, undefined, or non-string inputs
  if (phoneNumber === null || phoneNumber === undefined) {
    return false;
  }
  
  // Convert to string if not already
  const phoneStr = String(phoneNumber);
  
  // Check for exactly 10 digits
  const phoneRegex = /^\d{10}$/;
  return phoneRegex.test(phoneStr);
};

/**
 * Format phone number for display
 * 
 * Formats a 10-digit phone number with spaces for readability.
 * 
 * @param {string} phoneNumber - 10-digit phone number
 * @returns {string} Formatted phone number (e.g., "98765 43210")
 */
const formatPhoneNumber = (phoneNumber) => {
  if (!validatePhoneNumber(phoneNumber)) {
    return phoneNumber;
  }
  
  // Format as XXXXX XXXXX
  return `${phoneNumber.slice(0, 5)} ${phoneNumber.slice(5)}`;
};

/**
 * Clean phone number input
 * 
 * Removes all non-digit characters from phone input.
 * 
 * @param {string} input - Raw phone input
 * @returns {string} Cleaned phone number with only digits
 */
const cleanPhoneNumber = (input) => {
  if (!input) return '';
  return String(input).replace(/[^0-9]/g, '');
};

/**
 * Get phone validation error message
 * 
 * Returns appropriate error message based on phone number validation.
 * 
 * @param {string} phoneNumber - Phone number to validate
 * @returns {string|null} Error message or null if valid
 */
const getPhoneValidationError = (phoneNumber) => {
  if (!phoneNumber || phoneNumber.length === 0) {
    return 'Please enter your phone number';
  }
  
  const cleaned = cleanPhoneNumber(phoneNumber);
  
  if (cleaned.length < 10) {
    return 'Please enter a valid 10-digit phone number';
  }
  
  if (cleaned.length > 10) {
    return 'Phone number should be 10 digits';
  }
  
  if (!validatePhoneNumber(cleaned)) {
    return 'Please enter a valid phone number';
  }
  
  return null;
};

module.exports = {
  validatePhoneNumber,
  formatPhoneNumber,
  cleanPhoneNumber,
  getPhoneValidationError,
};
