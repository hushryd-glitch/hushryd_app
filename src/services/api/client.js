/**
 * API Client for HushRyd Mobile App
 * 
 * Provides HTTP methods with auth token injection, retry logic, and timeout handling.
 * Requirements: 2.1, 3.2, 13.5
 */

import axios from 'axios';
import { API_BASE_URL, REQUEST_TIMEOUT, MAX_RETRIES } from './config';
import { handleApiError, isRetryableError, NetworkErrorCode } from './errors';

/**
 * @typedef {Object} ApiResponse
 * @property {boolean} success
 * @property {*} [data]
 * @property {string} [error]
 * @property {string} [code]
 */

/**
 * @typedef {Object} RequestConfig
 * @property {Object.<string, string>} [headers]
 * @property {number} [timeout]
 * @property {boolean} [retry]
 */

// Token storage reference - will be set by auth service
let tokenGetter = null;
let tokenClearer = null;

/**
 * Set the token getter function (called by auth service)
 * @param {Function} getter - Function that returns the auth token
 * @param {Function} clearer - Function to clear credentials on session expiry
 */
export const setTokenHandlers = (getter, clearer) => {
  tokenGetter = getter;
  tokenClearer = clearer;
};

// Create axios instance
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: REQUEST_TIMEOUT,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor for auth token injection
apiClient.interceptors.request.use(
  async (config) => {
    if (tokenGetter) {
      const token = await tokenGetter();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Session expiry callback reference
let sessionExpiryCallback = null;

/**
 * Set the session expiry callback
 * @param {Function} callback - Function to call when session expires
 */
export const setSessionExpiryCallback = (callback) => {
  sessionExpiryCallback = callback;
};

/**
 * Check if error indicates session expiry
 * @param {Object} error - Axios error
 * @returns {boolean}
 */
export const isSessionExpiredError = (error) => {
  const statusCode = error.response?.status;
  const responseData = error.response?.data;
  
  // 401 Unauthorized indicates session expiry
  if (statusCode === 401) {
    return true;
  }
  
  // Check for specific error codes that indicate session expiry
  const expiryErrorCodes = [
    'TOKEN_EXPIRED',
    'SESSION_EXPIRED',
    'INVALID_TOKEN',
    'AUTH_REQUIRED',
  ];
  
  if (responseData?.code && expiryErrorCodes.includes(responseData.code)) {
    return true;
  }
  
  return false;
};

// Response interceptor for error handling and session expiry
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    // Handle session expiry (401 Unauthorized or specific error codes)
    if (isSessionExpiredError(error)) {
      // Clear credentials
      if (tokenClearer) {
        await tokenClearer();
      }
      // Trigger session expiry callback for navigation
      if (sessionExpiryCallback) {
        sessionExpiryCallback();
      }
    }
    return Promise.reject(error);
  }
);


/**
 * Execute request with retry logic
 * @param {Function} requestFn - The request function to execute
 * @param {number} retries - Number of retries remaining
 * @returns {Promise<ApiResponse>}
 */
const executeWithRetry = async (requestFn, retries = MAX_RETRIES) => {
  try {
    const response = await requestFn();
    return {
      success: true,
      data: response.data,
    };
  } catch (error) {
    if (retries > 0 && isRetryableError(error)) {
      // Exponential backoff: 1s, 2s, 4s
      const delay = Math.pow(2, MAX_RETRIES - retries) * 1000;
      await new Promise((resolve) => setTimeout(resolve, delay));
      return executeWithRetry(requestFn, retries - 1);
    }
    return handleApiError(error);
  }
};

/**
 * GET request
 * @param {string} url - API endpoint
 * @param {Object} [params] - Query parameters
 * @param {RequestConfig} [config] - Additional config
 * @returns {Promise<ApiResponse>}
 */
export const get = async (url, params = {}, config = {}) => {
  const shouldRetry = config.retry !== false;
  return executeWithRetry(
    () => apiClient.get(url, { params, ...config }),
    shouldRetry ? MAX_RETRIES : 0
  );
};

/**
 * POST request
 * @param {string} url - API endpoint
 * @param {Object} [data] - Request body
 * @param {RequestConfig} [config] - Additional config
 * @returns {Promise<ApiResponse>}
 */
export const post = async (url, data = {}, config = {}) => {
  const shouldRetry = config.retry !== false;
  return executeWithRetry(
    () => apiClient.post(url, data, config),
    shouldRetry ? MAX_RETRIES : 0
  );
};

/**
 * PUT request
 * @param {string} url - API endpoint
 * @param {Object} [data] - Request body
 * @param {RequestConfig} [config] - Additional config
 * @returns {Promise<ApiResponse>}
 */
export const put = async (url, data = {}, config = {}) => {
  const shouldRetry = config.retry !== false;
  return executeWithRetry(
    () => apiClient.put(url, data, config),
    shouldRetry ? MAX_RETRIES : 0
  );
};

/**
 * DELETE request
 * @param {string} url - API endpoint
 * @param {RequestConfig} [config] - Additional config
 * @returns {Promise<ApiResponse>}
 */
export const del = async (url, config = {}) => {
  const shouldRetry = config.retry !== false;
  return executeWithRetry(
    () => apiClient.delete(url, config),
    shouldRetry ? MAX_RETRIES : 0
  );
};

/**
 * Format search parameters for API request
 * Ensures all non-null parameters are included in correct format
 * @param {Object} params - Search parameters
 * @returns {Object} Formatted parameters
 */
export const formatSearchParams = (params) => {
  const formatted = {};
  
  Object.entries(params).forEach(([key, value]) => {
    if (value !== null && value !== undefined && value !== '') {
      // Handle coordinates objects
      if (key === 'sourceCoords' || key === 'destCoords') {
        if (value.lat !== undefined && value.lng !== undefined) {
          formatted[`${key}Lat`] = value.lat;
          formatted[`${key}Lng`] = value.lng;
        }
      } else {
        formatted[key] = value;
      }
    }
  });
  
  return formatted;
};

export default {
  get,
  post,
  put,
  delete: del,
  setTokenHandlers,
  setSessionExpiryCallback,
  isSessionExpiredError,
  formatSearchParams,
};
