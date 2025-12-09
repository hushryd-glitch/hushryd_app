/**
 * Mock API Interceptor for Demo Mode
 * 
 * Wraps the API client to intercept calls when demo mode is enabled.
 * Routes requests to mock handlers or passes through to real API.
 * Requirements: 1.1, 1.3
 */

import { isDemoMode } from './demoConfig';
import * as realApiClient from '../api/client';

// Handler registries for different API endpoints
const mockHandlers = {
  get: new Map(),
  post: new Map(),
  put: new Map(),
  delete: new Map(),
};

/**
 * Register a mock handler for GET requests
 * @param {string|RegExp} pattern - URL pattern to match
 * @param {Function} handler - Handler function (url, params) => response
 */
export const registerGetHandler = (pattern, handler) => {
  mockHandlers.get.set(pattern, handler);
};

/**
 * Register a mock handler for POST requests
 * @param {string|RegExp} pattern - URL pattern to match
 * @param {Function} handler - Handler function (url, data) => response
 */
export const registerPostHandler = (pattern, handler) => {
  mockHandlers.post.set(pattern, handler);
};

/**
 * Register a mock handler for PUT requests
 * @param {string|RegExp} pattern - URL pattern to match
 * @param {Function} handler - Handler function (url, data) => response
 */
export const registerPutHandler = (pattern, handler) => {
  mockHandlers.put.set(pattern, handler);
};

/**
 * Register a mock handler for DELETE requests
 * @param {string|RegExp} pattern - URL pattern to match
 * @param {Function} handler - Handler function (url) => response
 */
export const registerDeleteHandler = (pattern, handler) => {
  mockHandlers.delete.set(pattern, handler);
};


/**
 * Find a matching handler for a URL
 * @param {Map} handlerMap - Map of handlers
 * @param {string} url - URL to match
 * @returns {Object|null} Handler and match result or null
 */
const findHandler = (handlerMap, url) => {
  for (const [pattern, handler] of handlerMap.entries()) {
    if (typeof pattern === 'string') {
      if (url === pattern || url.startsWith(pattern)) {
        return { handler, match: url };
      }
    } else if (pattern instanceof RegExp) {
      const match = url.match(pattern);
      if (match) {
        return { handler, match };
      }
    }
  }
  return null;
};

/**
 * Create a successful mock response
 * @param {*} data - Response data
 * @returns {Object} API response format
 */
export const mockSuccess = (data) => ({
  success: true,
  data,
});

/**
 * Create an error mock response
 * @param {string} error - Error message
 * @param {string} code - Error code
 * @returns {Object} API response format
 */
export const mockError = (error, code) => ({
  success: false,
  error,
  code,
});

/**
 * Simulate network delay for realistic demo experience
 * @param {number} minMs - Minimum delay in ms (default 100)
 * @param {number} maxMs - Maximum delay in ms (default 500)
 * @returns {Promise<void>}
 */
export const simulateDelay = async (minMs = 100, maxMs = 500) => {
  const delay = Math.floor(Math.random() * (maxMs - minMs + 1)) + minMs;
  await new Promise((resolve) => setTimeout(resolve, delay));
};

/**
 * Intercepted GET request
 * Routes to mock handler if demo mode enabled and handler exists
 * @param {string} url - API endpoint
 * @param {Object} params - Query parameters
 * @param {Object} config - Additional config
 * @returns {Promise<Object>} API response
 */
export const get = async (url, params = {}, config = {}) => {
  const demoEnabled = await isDemoMode();
  
  if (demoEnabled) {
    const result = findHandler(mockHandlers.get, url);
    if (result) {
      await simulateDelay();
      return result.handler(url, params, result.match);
    }
  }
  
  // Pass through to real API
  return realApiClient.get(url, params, config);
};

/**
 * Intercepted POST request
 * Routes to mock handler if demo mode enabled and handler exists
 * @param {string} url - API endpoint
 * @param {Object} data - Request body
 * @param {Object} config - Additional config
 * @returns {Promise<Object>} API response
 */
export const post = async (url, data = {}, config = {}) => {
  const demoEnabled = await isDemoMode();
  
  if (demoEnabled) {
    const result = findHandler(mockHandlers.post, url);
    if (result) {
      await simulateDelay();
      return result.handler(url, data, result.match);
    }
  }
  
  // Pass through to real API
  return realApiClient.post(url, data, config);
};

/**
 * Intercepted PUT request
 * Routes to mock handler if demo mode enabled and handler exists
 * @param {string} url - API endpoint
 * @param {Object} data - Request body
 * @param {Object} config - Additional config
 * @returns {Promise<Object>} API response
 */
export const put = async (url, data = {}, config = {}) => {
  const demoEnabled = await isDemoMode();
  
  if (demoEnabled) {
    const result = findHandler(mockHandlers.put, url);
    if (result) {
      await simulateDelay();
      return result.handler(url, data, result.match);
    }
  }
  
  // Pass through to real API
  return realApiClient.put(url, data, config);
};

/**
 * Intercepted DELETE request
 * Routes to mock handler if demo mode enabled and handler exists
 * @param {string} url - API endpoint
 * @param {Object} config - Additional config
 * @returns {Promise<Object>} API response
 */
export const del = async (url, config = {}) => {
  const demoEnabled = await isDemoMode();
  
  if (demoEnabled) {
    const result = findHandler(mockHandlers.delete, url);
    if (result) {
      await simulateDelay();
      return result.handler(url, result.match);
    }
  }
  
  // Pass through to real API
  return realApiClient.del(url, config);
};

/**
 * Clear all registered mock handlers
 * Useful for testing
 */
export const clearHandlers = () => {
  mockHandlers.get.clear();
  mockHandlers.post.clear();
  mockHandlers.put.clear();
  mockHandlers.delete.clear();
};

/**
 * Get count of registered handlers
 * @returns {Object} Handler counts by method
 */
export const getHandlerCounts = () => ({
  get: mockHandlers.get.size,
  post: mockHandlers.post.size,
  put: mockHandlers.put.size,
  delete: mockHandlers.delete.size,
});

// Re-export utility functions from real client
export const { setTokenHandlers, setSessionExpiryCallback, formatSearchParams } = realApiClient;

export default {
  get,
  post,
  put,
  delete: del,
  registerGetHandler,
  registerPostHandler,
  registerPutHandler,
  registerDeleteHandler,
  clearHandlers,
  getHandlerCounts,
  mockSuccess,
  mockError,
  simulateDelay,
  setTokenHandlers,
  setSessionExpiryCallback,
  formatSearchParams,
};
