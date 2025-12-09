/**
 * API Error Messages
 * 
 * Maps API error codes to user-friendly messages.
 * Requirements: 2.5, 11.4
 */

/**
 * API error code to message mapping
 */
export const API_ERROR_MESSAGES = {
  // Authentication errors
  'AUTH_001': 'Invalid request. Please try again.',
  'AUTH_002': 'OTP expired. Please request a new one.',
  'AUTH_003': 'Invalid OTP. Please check and try again.',
  'AUTH_004': 'Too many attempts. Please request a new OTP.',
  'AUTH_005': 'Phone number not registered.',
  'AUTH_006': 'Session expired. Please log in again.',
  
  // Booking errors
  'BOOKING_NOT_FOUND': 'Booking not found.',
  'BOOKING_CANCELLED': 'This booking has been cancelled.',
  'BOOKING_EXPIRED': 'This booking has expired.',
  'BOOKING_ALREADY_CONFIRMED': 'This booking is already confirmed.',
  
  // Trip errors
  'TRIP_NOT_FOUND': 'Trip not found or no longer available.',
  'TRIP_FULL': 'This trip is fully booked.',
  'TRIP_CANCELLED': 'This trip has been cancelled.',
  'TRIP_COMPLETED': 'This trip has already been completed.',
  'INSUFFICIENT_SEATS': 'Not enough seats available.',
  
  // Payment errors
  'PAYMENT_FAILED': 'Payment failed. Please try again.',
  'PAYMENT_CANCELLED': 'Payment was cancelled.',
  'PAYMENT_TIMEOUT': 'Payment timed out. Please try again.',
  'INVALID_PAYMENT_METHOD': 'Invalid payment method.',
  
  // Profile errors
  'PROFILE_NOT_FOUND': 'Profile not found.',
  'PROFILE_INCOMPLETE': 'Please complete your profile before booking. Name is required.',
  'EMERGENCY_CONTACT_REQUIRED': 'Please add at least one emergency contact before booking.',
  'INVALID_PHONE': 'Invalid phone number format.',
  'INVALID_EMAIL': 'Invalid email format.',
  
  // Booking validation errors
  'INVALID_BOOKING_DATA': 'Invalid booking data. Please check your input.',
  'DUPLICATE_BOOKING': 'You already have a booking for this trip.',
  'TRIP_NOT_AVAILABLE': 'This trip is not available for booking.',
  'INVALID_SEATS': 'Please select a valid number of seats.',
  'MAX_SEATS_EXCEEDED': 'Maximum 6 seats allowed per booking.',
  'INVALID_SEAT_COUNT': 'At least 1 seat is required.',
  
  // Driver errors
  'DRIVER_NOT_VERIFIED': 'Driver verification pending.',
  'DOCUMENT_REJECTED': 'Document was rejected. Please upload again.',
  'VEHICLE_NOT_REGISTERED': 'Vehicle not registered.',
  
  // Network error codes
  'NETWORK_NO_CONNECTION': 'Unable to connect. Please try again.',
  'NETWORK_TIMEOUT': 'Request timed out. Please try again.',
  'NETWORK_SERVER_ERROR': 'Unable to connect to server. Please try again.',
  'NETWORK_UNAUTHORIZED': 'Session expired. Please log in again.',
  'NETWORK_FORBIDDEN': 'You do not have permission to perform this action.',
  'NETWORK_NOT_FOUND': 'The requested resource was not found.',
  'NETWORK_VALIDATION_ERROR': 'Invalid data provided. Please check your input.',
  'NETWORK_UNKNOWN': 'An unexpected error occurred. Please try again.',
};

/**
 * Get user-friendly error message for an error code
 * @param {string} code - Error code
 * @returns {string} User-friendly error message
 */
export const getErrorMessage = (code) => {
  return API_ERROR_MESSAGES[code] || API_ERROR_MESSAGES['NETWORK_UNKNOWN'];
};

/**
 * Get retry message based on error type
 * @param {string} code - Error code
 * @returns {string} Retry message
 */
export const getRetryMessage = (code) => {
  const retryableCodes = [
    'NETWORK_NO_CONNECTION',
    'NETWORK_TIMEOUT',
    'NETWORK_SERVER_ERROR',
    'PAYMENT_FAILED',
    'PAYMENT_TIMEOUT',
  ];
  if (retryableCodes.includes(code)) {
    return 'Tap to retry';
  }
  return '';
};

/**
 * Network error codes that can be retried
 */
const RETRYABLE_ERROR_CODES = [
  'NETWORK_NO_CONNECTION',
  'NETWORK_TIMEOUT',
  'NETWORK_SERVER_ERROR',
  'PAYMENT_FAILED',
  'PAYMENT_TIMEOUT',
];

/**
 * HTTP status code to error code mapping
 */
const HTTP_STATUS_TO_ERROR_CODE = {
  0: 'NETWORK_NO_CONNECTION',
  400: 'NETWORK_VALIDATION_ERROR',
  401: 'NETWORK_UNAUTHORIZED',
  403: 'NETWORK_FORBIDDEN',
  404: 'NETWORK_NOT_FOUND',
  408: 'NETWORK_TIMEOUT',
  429: 'NETWORK_TIMEOUT',
  500: 'NETWORK_SERVER_ERROR',
  502: 'NETWORK_SERVER_ERROR',
  503: 'NETWORK_SERVER_ERROR',
  504: 'NETWORK_TIMEOUT',
};

/**
 * @typedef {Object} FormattedNetworkError
 * @property {string} message - User-friendly error message
 * @property {string} code - Error code for programmatic handling
 * @property {boolean} canRetry - Whether the operation can be retried
 * @property {string} retryMessage - Message to display for retry action
 */

/**
 * Format a network error into a user-friendly response
 * 
 * Maps error codes and HTTP status codes to user-friendly messages
 * and includes retry option information.
 * 
 * Requirements: 6.5
 * 
 * @param {Object|string|Error} error - The error to format
 * @param {string} [error.code] - Error code
 * @param {number} [error.status] - HTTP status code
 * @param {string} [error.message] - Error message
 * @returns {FormattedNetworkError} Formatted error with message and retry info
 * 
 * @example
 * formatNetworkError({ code: 'NETWORK_TIMEOUT' })
 * // Returns: { message: 'Request timed out...', code: 'NETWORK_TIMEOUT', canRetry: true, retryMessage: 'Tap to retry' }
 * 
 * formatNetworkError({ status: 404 })
 * // Returns: { message: 'The requested resource...', code: 'NETWORK_NOT_FOUND', canRetry: false, retryMessage: '' }
 */
export const formatNetworkError = (error) => {
  // Handle null/undefined
  if (!error) {
    return {
      message: API_ERROR_MESSAGES['NETWORK_UNKNOWN'],
      code: 'NETWORK_UNKNOWN',
      canRetry: false,
      retryMessage: '',
    };
  }

  // Handle string errors
  if (typeof error === 'string') {
    const code = API_ERROR_MESSAGES[error] ? error : 'NETWORK_UNKNOWN';
    const canRetry = RETRYABLE_ERROR_CODES.includes(code);
    return {
      message: API_ERROR_MESSAGES[code] || API_ERROR_MESSAGES['NETWORK_UNKNOWN'],
      code,
      canRetry,
      retryMessage: canRetry ? 'Tap to retry' : '',
    };
  }

  // Handle Error objects
  if (error instanceof Error) {
    // Check for timeout errors first
    if (error.message.includes('timeout') || error.message.includes('Timeout')) {
      return {
        message: API_ERROR_MESSAGES['NETWORK_TIMEOUT'],
        code: 'NETWORK_TIMEOUT',
        canRetry: true,
        retryMessage: 'Tap to retry',
      };
    }
    
    // For network errors, show server error instead of "no internet" - less alarming
    if (error.message === 'Network request failed' || error.message.includes('network')) {
      return {
        message: API_ERROR_MESSAGES['NETWORK_SERVER_ERROR'],
        code: 'NETWORK_SERVER_ERROR',
        canRetry: true,
        retryMessage: 'Tap to retry',
      };
    }
  }

  // Determine error code from various sources
  let errorCode = 'NETWORK_UNKNOWN';
  
  // Check for explicit error code
  if (error.code && API_ERROR_MESSAGES[error.code]) {
    errorCode = error.code;
  }
  // Check for HTTP status code
  else if (error.status && HTTP_STATUS_TO_ERROR_CODE[error.status]) {
    errorCode = HTTP_STATUS_TO_ERROR_CODE[error.status];
  }
  // Check for response status
  else if (error.response?.status && HTTP_STATUS_TO_ERROR_CODE[error.response.status]) {
    errorCode = HTTP_STATUS_TO_ERROR_CODE[error.response.status];
  }
  // Check for statusCode property
  else if (error.statusCode && HTTP_STATUS_TO_ERROR_CODE[error.statusCode]) {
    errorCode = HTTP_STATUS_TO_ERROR_CODE[error.statusCode];
  }

  const canRetry = RETRYABLE_ERROR_CODES.includes(errorCode);
  
  return {
    message: API_ERROR_MESSAGES[errorCode] || API_ERROR_MESSAGES['NETWORK_UNKNOWN'],
    code: errorCode,
    canRetry,
    retryMessage: canRetry ? 'Tap to retry' : '',
  };
};

/**
 * Check if an error is retryable
 * @param {string} code - Error code
 * @returns {boolean} Whether the error can be retried
 */
export const isRetryableError = (code) => {
  return RETRYABLE_ERROR_CODES.includes(code);
};
