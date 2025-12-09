/**
 * Property-Based Tests for Error Message Formatting
 * 
 * Tests the network error formatting logic using fast-check.
 * **Feature: mobile-app-ui-enhancements, Property 18: Network Error Message Formatting**
 * **Validates: Requirements 6.5**
 */

const fc = require('fast-check');
const {
  formatNetworkError,
  API_ERROR_MESSAGES,
  getErrorMessage,
  isRetryableError,
} = require('../../src/services/api/errorMessages');

describe('Error Message Formatting Properties', () => {
  /**
   * **Feature: mobile-app-ui-enhancements, Property 18: Network Error Message Formatting**
   * 
   * For any network error code, the error handler should return a user-friendly
   * message string (not technical error codes) and include a retry option.
   */
  describe('Property 18: Network Error Message Formatting', () => {
    // All known error codes
    const knownErrorCodes = Object.keys(API_ERROR_MESSAGES);
    
    // Retryable error codes
    const retryableErrorCodes = [
      'NETWORK_NO_CONNECTION',
      'NETWORK_TIMEOUT',
      'NETWORK_SERVER_ERROR',
      'PAYMENT_FAILED',
      'PAYMENT_TIMEOUT',
    ];

    // Non-retryable error codes
    const nonRetryableErrorCodes = knownErrorCodes.filter(
      code => !retryableErrorCodes.includes(code)
    );

    it('should return user-friendly message for any known error code', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(...knownErrorCodes),
          (errorCode) => {
            const result = formatNetworkError({ code: errorCode });
            
            // Message should be a non-empty string
            const hasMessage = typeof result.message === 'string' && result.message.length > 0;
            
            // Message should not be the raw error code
            const isUserFriendly = result.message !== errorCode;
            
            // Should have a code property
            const hasCode = typeof result.code === 'string';
            
            // Should have canRetry boolean
            const hasCanRetry = typeof result.canRetry === 'boolean';
            
            // Should have retryMessage string
            const hasRetryMessage = typeof result.retryMessage === 'string';
            
            return hasMessage && isUserFriendly && hasCode && hasCanRetry && hasRetryMessage;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should include retry option for retryable errors', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(...retryableErrorCodes),
          (errorCode) => {
            const result = formatNetworkError({ code: errorCode });
            
            // Should be marked as retryable
            const isRetryable = result.canRetry === true;
            
            // Should have a non-empty retry message
            const hasRetryMessage = result.retryMessage.length > 0;
            
            return isRetryable && hasRetryMessage;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should not include retry option for non-retryable errors', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(...nonRetryableErrorCodes),
          (errorCode) => {
            const result = formatNetworkError({ code: errorCode });
            
            // Should not be marked as retryable
            const isNotRetryable = result.canRetry === false;
            
            // Should have empty retry message
            const noRetryMessage = result.retryMessage === '';
            
            return isNotRetryable && noRetryMessage;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should handle HTTP status codes correctly', () => {
      const httpStatusCodes = [0, 400, 401, 403, 404, 408, 429, 500, 502, 503, 504];
      
      fc.assert(
        fc.property(
          fc.constantFrom(...httpStatusCodes),
          (statusCode) => {
            const result = formatNetworkError({ status: statusCode });
            
            // Should return a valid formatted error
            const hasMessage = typeof result.message === 'string' && result.message.length > 0;
            const hasCode = typeof result.code === 'string';
            const hasCanRetry = typeof result.canRetry === 'boolean';
            const hasRetryMessage = typeof result.retryMessage === 'string';
            
            return hasMessage && hasCode && hasCanRetry && hasRetryMessage;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should handle string error codes', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(...knownErrorCodes),
          (errorCode) => {
            const result = formatNetworkError(errorCode);
            
            // Should return a valid formatted error
            const hasMessage = typeof result.message === 'string' && result.message.length > 0;
            const hasCode = typeof result.code === 'string';
            
            return hasMessage && hasCode;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should handle null/undefined gracefully', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(null, undefined),
          (invalidInput) => {
            const result = formatNetworkError(invalidInput);
            
            // Should return a valid formatted error with unknown code
            const hasMessage = typeof result.message === 'string' && result.message.length > 0;
            const hasUnknownCode = result.code === 'NETWORK_UNKNOWN';
            const hasCanRetry = typeof result.canRetry === 'boolean';
            
            return hasMessage && hasUnknownCode && hasCanRetry;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should handle unknown error codes with fallback message', () => {
      // Reserved JavaScript property names to exclude
      const reservedProps = ['constructor', 'prototype', '__proto__', 'hasOwnProperty', 'toString', 'valueOf'];
      
      fc.assert(
        fc.property(
          fc.string({ minLength: 1, maxLength: 50 }).filter(s => 
            !knownErrorCodes.includes(s) && !reservedProps.includes(s)
          ),
          (unknownCode) => {
            const result = formatNetworkError({ code: unknownCode });
            
            // Should return a valid formatted error
            const hasMessage = typeof result.message === 'string' && result.message.length > 0;
            
            // Should use NETWORK_UNKNOWN code
            const usesUnknownCode = result.code === 'NETWORK_UNKNOWN';
            
            return hasMessage && usesUnknownCode;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return consistent message for same error code', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(...knownErrorCodes),
          (errorCode) => {
            const result1 = formatNetworkError({ code: errorCode });
            const result2 = formatNetworkError({ code: errorCode });
            
            // Same input should produce same output
            return (
              result1.message === result2.message &&
              result1.code === result2.code &&
              result1.canRetry === result2.canRetry &&
              result1.retryMessage === result2.retryMessage
            );
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('getErrorMessage function', () => {
    it('should return message for known codes', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(...Object.keys(API_ERROR_MESSAGES)),
          (code) => {
            const message = getErrorMessage(code);
            return typeof message === 'string' && message.length > 0;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return fallback for unknown codes', () => {
      // Reserved JavaScript property names to exclude
      const reservedProps = ['constructor', 'prototype', '__proto__', 'hasOwnProperty', 'toString', 'valueOf', 'toLocaleString', 'isPrototypeOf', 'propertyIsEnumerable'];
      
      fc.assert(
        fc.property(
          fc.string({ minLength: 1, maxLength: 50 }).filter(s => 
            !Object.keys(API_ERROR_MESSAGES).includes(s) && !reservedProps.includes(s)
          ),
          (unknownCode) => {
            const message = getErrorMessage(unknownCode);
            return message === API_ERROR_MESSAGES['NETWORK_UNKNOWN'];
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('isRetryableError function', () => {
    const retryableCodes = [
      'NETWORK_NO_CONNECTION',
      'NETWORK_TIMEOUT',
      'NETWORK_SERVER_ERROR',
      'PAYMENT_FAILED',
      'PAYMENT_TIMEOUT',
    ];

    it('should return true for retryable codes', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(...retryableCodes),
          (code) => {
            return isRetryableError(code) === true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return false for non-retryable codes', () => {
      const nonRetryableCodes = Object.keys(API_ERROR_MESSAGES).filter(
        code => !retryableCodes.includes(code)
      );
      
      fc.assert(
        fc.property(
          fc.constantFrom(...nonRetryableCodes),
          (code) => {
            return isRetryableError(code) === false;
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
