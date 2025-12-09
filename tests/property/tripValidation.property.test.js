/**
 * Property-Based Tests for Trip Validation
 * 
 * Tests the trip creation validation logic using fast-check.
 * **Feature: mobile-app-ui-enhancements, Property 17: Trip Creation Validation**
 * **Validates: Requirements 6.2**
 */

const fc = require('fast-check');
const {
  validateTripForm,
  validateLocation,
  validateDate,
  validateTime,
  validateSeats,
  validateFare,
} = require('../../src/utils/tripValidation');

describe('Trip Validation Properties', () => {
  /**
   * **Feature: mobile-app-ui-enhancements, Property 17: Trip Creation Validation**
   * 
   * For any trip creation form submission, the validation should fail if any
   * required field (source, destination, date, time, seats, fare) is empty or invalid.
   */
  describe('Property 17: Trip Creation Validation', () => {
    // Generator for valid location objects
    const validLocationArb = fc.record({
      address: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
      city: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
    });

    // Generator for future dates (starting tomorrow to avoid time-of-day issues)
    // Filter out invalid dates (NaN)
    const futureDateArb = fc.date({
      min: new Date(Date.now() + 24 * 60 * 60 * 1000), // Tomorrow
      max: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
    }).filter(d => !isNaN(d.getTime()));

    // Generator for valid time strings (HH:MM format)
    const validTimeArb = fc.tuple(
      fc.integer({ min: 0, max: 23 }),
      fc.integer({ min: 0, max: 59 })
    ).map(([h, m]) => `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`);

    // Generator for valid seat counts (1-8)
    const validSeatsArb = fc.integer({ min: 1, max: 8 });

    // Generator for valid fare amounts (50-50000)
    const validFareArb = fc.integer({ min: 50, max: 50000 });

    // Generator for complete valid trip form
    const validTripFormArb = fc.record({
      source: validLocationArb,
      destination: validLocationArb,
      date: futureDateArb,
      time: validTimeArb,
      seats: validSeatsArb,
      fare: validFareArb,
    }).filter(form => {
      // Ensure source and destination are different
      const sourceStr = (form.source.address || form.source.city || '').toLowerCase().trim();
      const destStr = (form.destination.address || form.destination.city || '').toLowerCase().trim();
      return sourceStr !== destStr;
    });

    it('should accept valid trip forms with all required fields', () => {
      fc.assert(
        fc.property(validTripFormArb, (formData) => {
          const result = validateTripForm(formData);
          return result.isValid === true && Object.keys(result.errors).length === 0;
        }),
        { numRuns: 100 }
      );
    });

    it('should reject forms with missing source', () => {
      fc.assert(
        fc.property(
          validTripFormArb,
          fc.constantFrom(null, undefined, {}),
          (validForm, invalidSource) => {
            const formData = { ...validForm, source: invalidSource };
            const result = validateTripForm(formData);
            return result.isValid === false && result.errors.source !== undefined;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should reject forms with missing destination', () => {
      fc.assert(
        fc.property(
          validTripFormArb,
          fc.constantFrom(null, undefined, {}),
          (validForm, invalidDest) => {
            const formData = { ...validForm, destination: invalidDest };
            const result = validateTripForm(formData);
            return result.isValid === false && result.errors.destination !== undefined;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should reject forms with missing date', () => {
      fc.assert(
        fc.property(
          validTripFormArb,
          fc.constantFrom(null, undefined, ''),
          (validForm, invalidDate) => {
            const formData = { ...validForm, date: invalidDate };
            const result = validateTripForm(formData);
            return result.isValid === false && result.errors.date !== undefined;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should reject forms with missing time', () => {
      fc.assert(
        fc.property(
          validTripFormArb,
          fc.constantFrom(null, undefined, ''),
          (validForm, invalidTime) => {
            const formData = { ...validForm, time: invalidTime };
            const result = validateTripForm(formData);
            return result.isValid === false && result.errors.time !== undefined;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should reject forms with missing seats', () => {
      fc.assert(
        fc.property(
          validTripFormArb,
          fc.constantFrom(null, undefined, ''),
          (validForm, invalidSeats) => {
            const formData = { ...validForm, seats: invalidSeats };
            const result = validateTripForm(formData);
            return result.isValid === false && result.errors.seats !== undefined;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should reject forms with missing fare', () => {
      fc.assert(
        fc.property(
          validTripFormArb,
          fc.constantFrom(null, undefined, ''),
          (validForm, invalidFare) => {
            const formData = { ...validForm, fare: invalidFare };
            const result = validateTripForm(formData);
            return result.isValid === false && result.errors.fare !== undefined;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should reject forms with invalid seat counts (< 1 or > 8)', () => {
      fc.assert(
        fc.property(
          validTripFormArb,
          fc.oneof(
            fc.integer({ min: -100, max: 0 }),
            fc.integer({ min: 9, max: 100 })
          ),
          (validForm, invalidSeats) => {
            const formData = { ...validForm, seats: invalidSeats };
            const result = validateTripForm(formData);
            return result.isValid === false && result.errors.seats !== undefined;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should reject forms with invalid fare (< 50 or > 50000)', () => {
      fc.assert(
        fc.property(
          validTripFormArb,
          fc.oneof(
            fc.integer({ min: -1000, max: 49 }),
            fc.integer({ min: 50001, max: 100000 })
          ),
          (validForm, invalidFare) => {
            const formData = { ...validForm, fare: invalidFare };
            const result = validateTripForm(formData);
            return result.isValid === false && result.errors.fare !== undefined;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should reject forms with past dates', () => {
      fc.assert(
        fc.property(
          validTripFormArb,
          fc.date({
            min: new Date(2020, 0, 1),
            max: new Date(Date.now() - 24 * 60 * 60 * 1000), // Yesterday
          }),
          (validForm, pastDate) => {
            const formData = { ...validForm, date: pastDate };
            const result = validateTripForm(formData);
            return result.isValid === false && result.errors.date !== undefined;
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Individual Field Validation', () => {
    it('validateLocation should accept locations with valid address', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
          (address) => {
            const result = validateLocation({ address });
            return result === null;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('validateLocation should accept locations with valid city', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
          (city) => {
            const result = validateLocation({ city });
            return result === null;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('validateSeats should accept integers between 1 and 8', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 8 }),
          (seats) => {
            const result = validateSeats(seats);
            return result === null;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('validateFare should accept amounts between 50 and 50000', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 50, max: 50000 }),
          (fare) => {
            const result = validateFare(fare);
            return result === null;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('validateTime should accept valid HH:MM format', () => {
      fc.assert(
        fc.property(
          fc.tuple(
            fc.integer({ min: 0, max: 23 }),
            fc.integer({ min: 0, max: 59 })
          ),
          ([hours, minutes]) => {
            const time = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
            const result = validateTime(time);
            return result === null;
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
