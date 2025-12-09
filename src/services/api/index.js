/**
 * API Service Layer - Main Export
 * 
 * Routes API calls through the mock interceptor which handles demo mode.
 * When demo mode is enabled, requests are routed to mock handlers.
 * When demo mode is disabled, requests pass through to the real API.
 * Requirements: 1.1, 1.3
 */

import mockInterceptor, { 
  get, 
  post, 
  put, 
  del, 
  setTokenHandlers, 
  setSessionExpiryCallback, 
  formatSearchParams 
} from '../demo/mockApiInterceptor';
import { isSessionExpiredError } from './client';

export { get, post, put, del, setTokenHandlers, setSessionExpiryCallback, isSessionExpiredError, formatSearchParams };
export { NetworkErrorCode, isRetryableError, getErrorCode, handleApiError, getErrorAction } from './errors';
export { API_ERROR_MESSAGES, getErrorMessage, getRetryMessage } from './errorMessages';
export { API_BASE_URL, REQUEST_TIMEOUT, MAX_RETRIES } from './config';

// Default export with all methods for convenience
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
