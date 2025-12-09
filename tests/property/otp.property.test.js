/**
 * Property-Based Tests for OTP Input Utilities
 * 
 * Tests OTP input auto-advance and error display properties.
 */

const fc = require('fast-check');
const {
  advanceFocus,
  formatOTPError,
  isValidOTPFormat,
  splitOTP,
  joinOTP,
  isOTPComplete,
  OTP_CONFIG,
} = require('../../src/services/auth/otpUtils');

describe('OTP Input Properties', () => {
  /**
   * **Feature: mobile-app-react-native, Property 2: OTP Input Auto-Advance**
   * **Validates: Requirements 2.3**
   * 
   * For any single digit entered in an OTP input field (positions 0-4),
   * the focus should advance to the next field (position + 1).
   * Position 5 (last field) should not advance.
   */
  it('should auto-advance focus to next field for any single digit input (positions 0-4)', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 4 }), // current position (0-4, not last)
        fc.integer({ min: 0, max: 9 }), // digit entered
        (position, digit) => {
          const nextPosition = advanceFocus(position, String(digit));
          return nextPosition === position + 1;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: mobile-app-react-native, Property 2: OTP Input Auto-Advance**
   * **Validates: Requirements 2.3**
   * 
   * For the last position (5), focus should not advance (returns -1).
   */
  it('should not advance focus from last position', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 9 }), // digit entered
        (digit) => {
          const lastPosition = OTP_CONFIG.LENGTH - 1; // position 5
          const nextPosition = advanceFocus(lastPosition, String(digit));
          return nextPosition === -1;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: mobile-app-react-native, Property 2: OTP Input Auto-Advance**
   * **Validates: Requirements 2.3**
   * 
   * For non-digit input, focus should not advance (returns -1).
   */
  it('should not advance focus for non-digit input', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 5 }), // any position
        fc.string({ minLength: 1, maxLength: 5 }).filter(s => !/^\d$/.test(s)), // non-single-digit
        (position, value) => {
          const nextPosition = advanceFocus(position, value);
          return nextPosition === -1;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: mobile-app-react-native, Property 3: OTP Error Display with Attempts**
   * **Validates: Requirements 2.5**
   * 
   * For any incorrect OTP submission with N remaining attempts (where N > 0),
   * the error message should contain the remaining attempts count (N-1).
   */
  it('should display remaining attempts in error message', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 2, max: 10 }), // remaining attempts (at least 2 to have N-1 > 0)
        (remainingAttempts) => {
          const errorMessage = formatOTPError(remainingAttempts);
          const attemptsAfterThis = remainingAttempts - 1;
          return errorMessage.includes(String(attemptsAfterThis));
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: mobile-app-react-native, Property 3: OTP Error Display with Attempts**
   * **Validates: Requirements 2.5**
   * 
   * When remaining attempts is 1, error should indicate "last attempt".
   */
  it('should indicate last attempt when only 1 attempt remains', () => {
    const errorMessage = formatOTPError(1);
    expect(errorMessage.toLowerCase()).toContain('last');
  });

  /**
   * **Feature: mobile-app-react-native, Property 3: OTP Error Display with Attempts**
   * **Validates: Requirements 2.5**
   * 
   * When remaining attempts is 0 or less, error should indicate too many attempts.
   */
  it('should indicate too many attempts when no attempts remain', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: -10, max: 0 }), // zero or negative attempts
        (remainingAttempts) => {
          const errorMessage = formatOTPError(remainingAttempts);
          return errorMessage.toLowerCase().includes('too many') || 
                 errorMessage.toLowerCase().includes('request a new');
        }
      ),
      { numRuns: 100 }
    );
  });
});

describe('OTP Validation Properties', () => {
  /**
   * Valid OTP format should be exactly 6 digits
   */
  it('should validate 6-digit OTP as valid', () => {
    fc.assert(
      fc.property(
        fc.stringMatching(/^\d{6}$/), // exactly 6 digits
        (otp) => {
          return isValidOTPFormat(otp) === true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Invalid OTP formats should be rejected
   */
  it('should reject OTP with wrong length', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          fc.stringMatching(/^\d{0,5}$/), // less than 6 digits
          fc.stringMatching(/^\d{7,12}$/) // more than 6 digits
        ),
        (otp) => {
          return isValidOTPFormat(otp) === false;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Split and join should be round-trip consistent
   */
  it('should round-trip split and join OTP', () => {
    fc.assert(
      fc.property(
        fc.stringMatching(/^\d{6}$/), // valid 6-digit OTP
        (otp) => {
          const digits = splitOTP(otp);
          const rejoined = joinOTP(digits);
          return rejoined === otp;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Complete OTP should have all 6 digits filled
   */
  it('should correctly identify complete OTP', () => {
    fc.assert(
      fc.property(
        fc.array(fc.stringMatching(/^\d$/), { minLength: 6, maxLength: 6 }), // 6 single digits
        (digits) => {
          return isOTPComplete(digits) === true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Incomplete OTP should not be marked as complete
   */
  it('should correctly identify incomplete OTP', () => {
    fc.assert(
      fc.property(
        fc.array(fc.stringMatching(/^\d$/), { minLength: 0, maxLength: 5 }), // less than 6 digits
        (digits) => {
          return isOTPComplete(digits) === false;
        }
      ),
      { numRuns: 100 }
    );
  });
});
