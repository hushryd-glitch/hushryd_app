/**
 * API Error Handling Utilities
 * 
 * Provides error codes, handlers, and retry logic for API requests.
 * Requirements: 2.5, 11.4
 */

import { getErrorMessage } from './errorMessages';

/**
 * Network error codes
 */
export const NetworkErrorCode = {
  NO_CONNECTION: 'NETWORK_NO_CONNECTION',
  TIMEOUT: 'NETWORK_TIMEOUT',
  SERVER_ERROR: 'NETWORK_SERVER_ERROR',
  UNAUTHORIZED: 'NETWORK_UNAUTHORIZED',
  FORBIDDEN: 'NETWORK_FORBIDDEN',
  NOT_FOUND: 'NETWORK_NOT_FOUND',
  VALIDATION_ERROR: 'NETWORK_VALIDATION_ERROR',
  UNKNOWN: 'NETWORK_UNKNOWN',
};

/**
 * Determine if an error is retryable
 * @param {Error} error - The error to check
 * @returns {boolean}
 */
export const isRetryableError = (error) => {
  if (!error.response) {
    return true;
  }
  const status = error.response?.status;
  if (status >= 500 && status < 600) {
    return true;
  }
  if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
    return true;
  }
  return false;
};

/**
 * Get error code from axios error
 * @param {Error} error - Axios error
 * @returns {string} Network error code
 */
export const getErrorCode = (error) => {
  if (!error.response) {
    // Check for timeout errors first
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      return NetworkErrorCode.TIMEOUT;
    }
    // Check for actual network errors vs server unreachable
    if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
      // Could be server unreachable, not necessarily no internet
      return NetworkErrorCode.SERVER_ERROR;
    }
    // Default to server error instead of no connection - less alarming for users
    return NetworkErrorCode.SERVER_ERROR;
  }
  const status = error.response.status;
  switch (status) {
    case 401:
      return NetworkErrorCode.UNAUTHORIZED;
    case 403:
      return NetworkErrorCode.FORBIDDEN;
    case 404:
      return NetworkErrorCode.NOT_FOUND;
    case 422:
      return NetworkErrorCode.VALIDATION_ERROR;
    default:
      if (status >= 500) {
        return NetworkErrorCode.SERVER_ERROR;
      }
      return NetworkErrorCode.UNKNOWN;
  }
};

/**
 * Handle API error and return standardized response
 * @param {Error} error - Axios error
 * @returns {Object} Standardized error response
 */
export const handleApiError = (error) => {
  const errorCode = getErrorCode(error);
  const apiErrorCode = error.response?.data?.code;
  const apiErrorMessage = error.response?.data?.error;
  
  // Use the API error message if available, otherwise fall back to mapped message
  let message;
  if (apiErrorCode) {
    message = getErrorMessage(apiErrorCode);
  } else if (apiErrorMessage) {
    // Use the direct error message from the API if no code mapping exists
    message = apiErrorMessage;
  } else {
    message = getErrorMessage(errorCode);
  }
  
  // Include validation details if present
  const validationDetails = error.response?.data?.details;
  
  return {
    success: false,
    error: message,
    code: apiErrorCode || errorCode,
    canRetry: isRetryableError(error),
    status: error.response?.status,
    details: validationDetails,
  };
};

/**
 * Get error action based on error type
 * @param {Error} error - The error
 * @returns {Object} ErrorAction
 */
export const getErrorAction = (error) => {
  const errorCode = getErrorCode(error);
  const message = getErrorMessage(errorCode);
  switch (errorCode) {
    case NetworkErrorCode.NO_CONNECTION:
      return { type: 'queue_offline', message, canRetry: true };
    case NetworkErrorCode.TIMEOUT:
      return { type: 'show_toast', message, canRetry: true };
    case NetworkErrorCode.UNAUTHORIZED:
      return { type: 'redirect', message, canRetry: false };
    case NetworkErrorCode.SERVER_ERROR:
      return { type: 'show_modal', message, canRetry: true };
    default:
      return { type: 'show_toast', message, canRetry: false };
  }
};
