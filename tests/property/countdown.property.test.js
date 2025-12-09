/**
 * Property-Based Tests for Countdown Timer Utility
 * 
 * Tests OTP countdown timer properties.
 * Requirements: 2.7
 */

const fc = require('fast-check');
const {
  calculateNextCountdownState,
  formatCountdown,
  isValidCountdownDuration,
  COUNTDOWN_CONFIG,
} = require('../../src/utils/countdown');

describe('Countdown Timer Properties', () => {
  /**
   * **Feature: mobile-app-ui-enhancements, Property 5: OTP Countdown Timer**
   * **Validates: Requirements 2.7**
   * 
   * For any OTP request, the countdown timer should start at 30 seconds
   * and decrement by 1 each second until reaching 0, at which point
   * the resend button becomes enabled.
   */
  describe('Property 5: OTP Countdown Timer', () => {
    it('should have default duration of 30 seconds', () => {
      expect(COUNTDOWN_CONFIG.DEFAULT_DURATION).toBe(30);
    });

    it('should decrement by 1 for any positive countdown value', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 1000 }), // any positive countdown value
          (currentSeconds) => {
            const nextState = calculateNextCountdownState(currentSeconds);
            return nextState.seconds === currentSeconds - 1;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should mark as complete when countdown reaches 0', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 1 }), // 0 or 1 second remaining
          (currentSeconds) => {
            const nextState = calculateNextCountdownState(currentSeconds);
            // When at 1, next is 0 and complete
            // When at 0, stays at 0 and complete
            if (currentSeconds === 1) {
              return nextState.seconds === 0 && nextState.isComplete === true;
            }
            if (currentSeconds === 0) {
              return nextState.seconds === 0 && nextState.isComplete === true;
            }
            return true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should not go below 0 for any countdown value', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: -100, max: 100 }), // any integer including negative
          (currentSeconds) => {
            const nextState = calculateNextCountdownState(currentSeconds);
            return nextState.seconds >= 0;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should be incomplete when seconds > 0', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 2, max: 1000 }), // countdown with more than 1 second
          (currentSeconds) => {
            const nextState = calculateNextCountdownState(currentSeconds);
            // After decrement, if still > 0, should not be complete
            return nextState.seconds > 0 ? nextState.isComplete === false : true;
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Countdown Formatting', () => {
    it('should format any valid seconds as M:SS', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 3600 }), // 0 to 1 hour
          (seconds) => {
            const formatted = formatCountdown(seconds);
            // Should match M:SS or MM:SS pattern
            const pattern = /^\d+:\d{2}$/;
            return pattern.test(formatted);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should format 30 seconds as "0:30"', () => {
      expect(formatCountdown(30)).toBe('0:30');
    });

    it('should format 0 seconds as "0:00"', () => {
      expect(formatCountdown(0)).toBe('0:00');
    });

    it('should format 90 seconds as "1:30"', () => {
      expect(formatCountdown(90)).toBe('1:30');
    });

    it('should handle negative values gracefully', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: -1000, max: -1 }), // negative values
          (seconds) => {
            const formatted = formatCountdown(seconds);
            return formatted === '0:00';
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should correctly calculate minutes and seconds for any value', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 3600 }),
          (totalSeconds) => {
            const formatted = formatCountdown(totalSeconds);
            const [mins, secs] = formatted.split(':').map(Number);
            // Verify the math is correct
            return mins * 60 + secs === totalSeconds;
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Duration Validation', () => {
    it('should validate positive numbers as valid duration', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 10000 }),
          (duration) => {
            return isValidCountdownDuration(duration) === true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should reject non-number values', () => {
      fc.assert(
        fc.property(
          fc.oneof(
            fc.string(),
            fc.boolean(),
            fc.constant(null),
            fc.constant(undefined),
            fc.array(fc.integer()),
            fc.object()
          ),
          (value) => {
            return isValidCountdownDuration(value) === false;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should reject negative numbers', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: -10000, max: -1 }),
          (duration) => {
            return isValidCountdownDuration(duration) === false;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should reject Infinity and NaN', () => {
      expect(isValidCountdownDuration(Infinity)).toBe(false);
      expect(isValidCountdownDuration(-Infinity)).toBe(false);
      expect(isValidCountdownDuration(NaN)).toBe(false);
    });
  });
});
