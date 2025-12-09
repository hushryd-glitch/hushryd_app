/**
 * Property-Based Tests for Validation Utilities
 * 
 * Tests phone number validation properties.
 * Requirements: 2.1
 */

const fc = require('fast-check');
const { validatePhoneNumber, cleanPhoneNumber, getPhoneValidationError } = require('../../src/utils/validation');

/**
 * Helper to generate a string of digits with specific length
 */
const digitString = (minLength, maxLength) => {
  return fc.array(
    fc.constantFrom('0', '1', '2', '3', '4', '5', '6', '7', '8', '9'),
    { minLength, maxLength }
  ).map(arr => arr.join(''));
};

describe('Phone Number Validation Properties', () => {
  /**
   * **Feature: mobile-app-ui-enhancements, Property 4: Phone Number Validation**
   * **Validates: Requirements 2.1**
   * 
   * For any phone number input, the validation function should return true 
   * only for 10-digit numeric strings (Indian format) and false for all other inputs.
   */
  describe('Property 4: Phone Number Validation', () => {
    it('should return true for valid 10-digit phone numbers', () => {
      fc.assert(
        fc.property(
          // Generate exactly 10 digit strings
          digitString(10, 10),
          (phoneNumber) => {
            const result = validatePhoneNumber(phoneNumber);
            return result === true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return false for phone numbers with less than 10 digits', () => {
      fc.assert(
        fc.property(
          // Generate digit strings with less than 10 characters
          digitString(0, 9),
          (phoneNumber) => {
            const result = validatePhoneNumber(phoneNumber);
            return result === false;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return false for phone numbers with more than 10 digits', () => {
      fc.assert(
        fc.property(
          // Generate digit strings with more than 10 characters
          digitString(11, 20),
          (phoneNumber) => {
            const result = validatePhoneNumber(phoneNumber);
            return result === false;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return false for strings containing non-digit characters', () => {
      fc.assert(
        fc.property(
          // Generate strings that contain at least one non-digit character
          fc.string({ minLength: 1, maxLength: 15 }).filter(s => /[^0-9]/.test(s)),
          (invalidPhone) => {
            const result = validatePhoneNumber(invalidPhone);
            return result === false;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return false for null and undefined inputs', () => {
      expect(validatePhoneNumber(null)).toBe(false);
      expect(validatePhoneNumber(undefined)).toBe(false);
    });

    it('should return false for empty string', () => {
      expect(validatePhoneNumber('')).toBe(false);
    });

    it('should handle numeric inputs by converting to string', () => {
      fc.assert(
        fc.property(
          // Generate 10-digit numbers (as integers)
          fc.integer({ min: 1000000000, max: 9999999999 }),
          (numericPhone) => {
            // When passed as number, should still validate correctly
            const result = validatePhoneNumber(numericPhone);
            return result === true;
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Phone Number Cleaning', () => {
    it('should remove all non-digit characters', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 0, maxLength: 30 }),
          (input) => {
            const cleaned = cleanPhoneNumber(input);
            // Result should only contain digits
            return /^\d*$/.test(cleaned);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should preserve all digits from input', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 0, maxLength: 30 }),
          (input) => {
            const cleaned = cleanPhoneNumber(input);
            // Extract digits from original input
            const expectedDigits = input.replace(/[^0-9]/g, '');
            return cleaned === expectedDigits;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return empty string for null/undefined', () => {
      expect(cleanPhoneNumber(null)).toBe('');
      expect(cleanPhoneNumber(undefined)).toBe('');
    });
  });

  describe('Phone Validation Error Messages', () => {
    it('should return null for valid 10-digit phone numbers', () => {
      fc.assert(
        fc.property(
          digitString(10, 10),
          (phoneNumber) => {
            const error = getPhoneValidationError(phoneNumber);
            return error === null;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return error message for invalid phone numbers', () => {
      fc.assert(
        fc.property(
          // Generate invalid phone numbers (not exactly 10 digits)
          digitString(0, 9),
          (phoneNumber) => {
            const error = getPhoneValidationError(phoneNumber);
            return typeof error === 'string' && error.length > 0;
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
