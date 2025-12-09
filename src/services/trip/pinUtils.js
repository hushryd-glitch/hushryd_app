/**
 * PIN Validation Utility Functions
 * 
 * Pure functions for validating passenger boarding PINs.
 * Requirements: 5.4
 */

/**
 * Validate PIN format
 * @param {string} pin - PIN to validate
 * @returns {boolean} True if valid 4-digit numeric PIN
 */
const validatePINFormat = (pin) => {
  if (typeof pin !== 'string') return false;
  return /^\d{4}$/.test(pin);
};

/**
 * Validate PIN against expected value
 * @param {string} inputPin - User entered PIN
 * @param {string} expectedPin - Expected PIN from booking
 * @returns {boolean} True if PINs match
 */
const validatePIN = (inputPin, expectedPin) => {
  if (!validatePINFormat(inputPin) || !validatePINFormat(expectedPin)) {
    return false;
  }
  return inputPin === expectedPin;
};

module.exports = {
  validatePINFormat,
  validatePIN,
};
