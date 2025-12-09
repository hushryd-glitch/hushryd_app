/**
 * Demo Mode Error Scenarios
 * 
 * Provides error scenario triggers for testing error handling in demo mode.
 * Specific phone numbers trigger specific error types.
 * 
 * Requirements: 8.1, 8.2, 8.3
 */

/**
 * Phone numbers that trigger specific error scenarios
 */
export const ERROR_PHONE_NUMBERS = {
  NETWORK_ERROR: '+919999999991',
  TRIP_FULL: '+919999999992',
  INVALID_OTP: '+919999999993',
  PAYMENT_FAILED: '+919999999994',
};

/**
 * Error codes used in error responses
 */
export const ERROR_CODES = {
  NETWORK_ERROR: 'NETWORK_ERROR',
  SEATS_UNAVAILABLE: 'SEATS_UNAVAILABLE',
  INVALID_OTP: 'INVALID_OTP',
  INVALID_PIN: 'INVALID_PIN',
  PAYMENT_FAILED: 'PAYMENT_FAILED',
  TRIP_NOT_FOUND: 'TRIP_NOT_FOUND',
  BOOKING_NOT_FOUND: 'BOOKING_NOT_FOUND',
};

/**
 * Predefined error responses for demo mode
 */
export const ERROR_RESPONSES = {
  NETWORK_ERROR: {
    success: false,
    error: 'Network connection failed',
    code: ERROR_CODES.NETWORK_ERROR,
  },
  TRIP_FULL: {
    success: false,
    error: 'No seats available on this trip',
    code: ERROR_CODES.SEATS_UNAVAILABLE,
  },
  INVALID_OTP: {
    success: false,
    error: 'Invalid OTP. Please try again.',
    code: ERROR_CODES.INVALID_OTP,
  },
  INVALID_PIN: {
    success: false,
    error: 'Invalid PIN. Please try again.',
    code: ERROR_CODES.INVALID_PIN,
  },
  PAYMENT_FAILED: {
    success: false,
    error: 'Payment processing failed',
    code: ERROR_CODES.PAYMENT_FAILED,
  },
  TRIP_NOT_FOUND: {
    success: false,
    error: 'Trip not found',
    code: ERROR_CODES.TRIP_NOT_FOUND,
  },
  BOOKING_NOT_FOUND: {
    success: false,
    error: 'Booking not found',
    code: ERROR_CODES.BOOKING_NOT_FOUND,
  },
};

/**
 * Check if a phone number should trigger an error scenario
 * 
 * @param {string} phoneNumber - Phone number to check
 * @returns {string|null} Error type if phone triggers error, null otherwise
 */
export const getErrorTypeForPhone = (phoneNumber) => {
  if (!phoneNumber) return null;
  
  // Normalize phone number (remove spaces, dashes)
  const normalized = phoneNumber.replace(/[\s-]/g, '');
  
  for (const [errorType, errorPhone] of Object.entries(ERROR_PHONE_NUMBERS)) {
    if (normalized === errorPhone || normalized.endsWith(errorPhone.slice(-10))) {
      return errorType;
    }
  }
  
  return null;
};

/**
 * Check if a phone number triggers a network error
 * 
 * @param {string} phoneNumber - Phone number to check
 * @returns {boolean} True if phone triggers network error
 */
export const isNetworkErrorPhone = (phoneNumber) => {
  return getErrorTypeForPhone(phoneNumber) === 'NETWORK_ERROR';
};

/**
 * Check if a phone number triggers an invalid OTP error
 * 
 * @param {string} phoneNumber - Phone number to check
 * @returns {boolean} True if phone triggers invalid OTP error
 */
export const isInvalidOtpPhone = (phoneNumber) => {
  return getErrorTypeForPhone(phoneNumber) === 'INVALID_OTP';
};

/**
 * Get error response for a phone number
 * 
 * @param {string} phoneNumber - Phone number to check
 * @returns {Object|null} Error response if phone triggers error, null otherwise
 */
export const getErrorResponseForPhone = (phoneNumber) => {
  const errorType = getErrorTypeForPhone(phoneNumber);
  if (!errorType) return null;
  
  return ERROR_RESPONSES[errorType] || null;
};

/**
 * Check if a trip is full (no available seats)
 * 
 * @param {Object} trip - Trip object to check
 * @returns {boolean} True if trip has no available seats
 */
export const isTripFull = (trip) => {
  if (!trip) return false;
  return trip.availableSeats === 0;
};

/**
 * Get error response for booking a full trip
 * 
 * @returns {Object} Error response for full trip
 */
export const getTripFullError = () => {
  return { ...ERROR_RESPONSES.TRIP_FULL };
};

/**
 * Validate PIN and return error if invalid
 * 
 * @param {string} expectedPin - Expected PIN from booking
 * @param {string} enteredPin - PIN entered by driver
 * @returns {Object|null} Error response if PIN invalid, null if valid
 */
export const validatePinOrError = (expectedPin, enteredPin) => {
  if (!expectedPin || !enteredPin) {
    return { ...ERROR_RESPONSES.INVALID_PIN };
  }
  
  if (expectedPin !== enteredPin) {
    return { ...ERROR_RESPONSES.INVALID_PIN };
  }
  
  return null; // PIN is valid
};

/**
 * Get error response for trip not found
 * 
 * @returns {Object} Error response for trip not found
 */
export const getTripNotFoundError = () => {
  return { ...ERROR_RESPONSES.TRIP_NOT_FOUND };
};

/**
 * Get error response for booking not found
 * 
 * @returns {Object} Error response for booking not found
 */
export const getBookingNotFoundError = () => {
  return { ...ERROR_RESPONSES.BOOKING_NOT_FOUND };
};

/**
 * Get error response for payment failure
 * 
 * @returns {Object} Error response for payment failure
 */
export const getPaymentFailedError = () => {
  return { ...ERROR_RESPONSES.PAYMENT_FAILED };
};

/**
 * Create a custom error response
 * 
 * @param {string} message - Error message
 * @param {string} code - Error code
 * @returns {Object} Error response object
 */
export const createErrorResponse = (message, code) => {
  return {
    success: false,
    error: message,
    code: code,
  };
};

export default {
  ERROR_PHONE_NUMBERS,
  ERROR_CODES,
  ERROR_RESPONSES,
  getErrorTypeForPhone,
  isNetworkErrorPhone,
  isInvalidOtpPhone,
  getErrorResponseForPhone,
  isTripFull,
  getTripFullError,
  validatePinOrError,
  getTripNotFoundError,
  getBookingNotFoundError,
  getPaymentFailedError,
  createErrorResponse,
};
