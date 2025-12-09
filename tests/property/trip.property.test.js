/**
 * Property-Based Tests for Trip Service
 * 
 * Tests route distance calculation, trip categorization, and PIN validation properties.
 */

const fc = require('fast-check');
const { 
  calculateHaversineDistance, 
  estimateRoadDistance 
} = require('../../src/services/trip/tripService');
const {
  TRIP_STATUS_CATEGORIES,
  getTripCategory,
  filterTripsByCategory,
} = require('../../src/services/trip/tripUtils');
const {
  validatePINFormat,
  validatePIN,
} = require('../../src/services/trip/pinUtils');

describe('Trip Route Distance Properties', () => {
  /**
   * **Feature: mobile-app-react-native, Property 10: Route Distance Calculation**
   * **Validates: Requirements 5.2**
   */
  describe('Property 10: Route Distance Calculation', () => {
    // Generate valid latitude (-90 to 90) and longitude (-180 to 180)
    // Use reasonable precision to avoid floating-point edge cases
    const coordinateArb = fc.record({
      lat: fc.double({ min: -90, max: 90, noNaN: true }),
      lng: fc.double({ min: -180, max: 180, noNaN: true })
    });

    // Generate coordinates with meaningful separation (at least 0.01 degrees ~ 1km)
    const separatedCoordinatesArb = fc.tuple(
      fc.double({ min: -89, max: 89, noNaN: true }),
      fc.double({ min: -179, max: 179, noNaN: true }),
      fc.double({ min: 0.01, max: 10, noNaN: true }), // lat offset
      fc.double({ min: 0.01, max: 10, noNaN: true })  // lng offset
    ).map(([lat, lng, latOffset, lngOffset]) => ({
      source: { lat, lng },
      destination: { 
        lat: Math.min(90, Math.max(-90, lat + latOffset)), 
        lng: Math.min(180, Math.max(-180, lng + lngOffset)) 
      }
    }));

    it('should return distance greater than 0 for coordinates with meaningful separation', () => {
      fc.assert(
        fc.property(
          separatedCoordinatesArb,
          ({ source, destination }) => {
            const distance = calculateHaversineDistance(source, destination);
            expect(distance).toBeGreaterThan(0);
            return distance > 0;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return 0 for identical source and destination coordinates', () => {
      fc.assert(
        fc.property(
          coordinateArb,
          (coords) => {
            const distance = calculateHaversineDistance(coords, coords);
            expect(distance).toBe(0);
            return distance === 0;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return estimated road distance <= straight-line distance * 1.4 for meaningful distances', () => {
      fc.assert(
        fc.property(
          separatedCoordinatesArb,
          ({ source, destination }) => {
            const straightLineDistance = calculateHaversineDistance(source, destination);
            const roadDistance = estimateRoadDistance(straightLineDistance);
            
            // Road distance should be <= straight-line * 1.4 (max road factor)
            // Add small epsilon for floating-point rounding tolerance
            const maxAllowedDistance = straightLineDistance * 1.4 + 0.1;
            expect(roadDistance).toBeLessThanOrEqual(maxAllowedDistance);
            return roadDistance <= maxAllowedDistance;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return 0 when source coordinates are missing', () => {
      fc.assert(
        fc.property(
          coordinateArb,
          (destination) => {
            const distance = calculateHaversineDistance(null, destination);
            expect(distance).toBe(0);
            return distance === 0;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return 0 when destination coordinates are missing', () => {
      fc.assert(
        fc.property(
          coordinateArb,
          (source) => {
            const distance = calculateHaversineDistance(source, null);
            expect(distance).toBe(0);
            return distance === 0;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should be symmetric - distance from A to B equals distance from B to A', () => {
      fc.assert(
        fc.property(
          coordinateArb,
          coordinateArb,
          (source, destination) => {
            const distanceAB = calculateHaversineDistance(source, destination);
            const distanceBA = calculateHaversineDistance(destination, source);
            expect(distanceAB).toBe(distanceBA);
            return distanceAB === distanceBA;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return non-negative distance for any valid coordinates', () => {
      fc.assert(
        fc.property(
          coordinateArb,
          coordinateArb,
          (source, destination) => {
            const distance = calculateHaversineDistance(source, destination);
            expect(distance).toBeGreaterThanOrEqual(0);
            return distance >= 0;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return road distance >= straight-line distance (roads are not straight)', () => {
      fc.assert(
        fc.property(
          coordinateArb,
          coordinateArb,
          (source, destination) => {
            const straightLineDistance = calculateHaversineDistance(source, destination);
            const roadDistance = estimateRoadDistance(straightLineDistance);
            
            // Road distance should be >= straight-line distance
            expect(roadDistance).toBeGreaterThanOrEqual(straightLineDistance);
            return roadDistance >= straightLineDistance;
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});

describe('Trip Categorization Properties', () => {
  /**
   * **Feature: mobile-app-react-native, Property 9: Trip Categorization by Status**
   * **Validates: Requirements 5.3**
   */
  describe('Property 9: Trip Categorization by Status', () => {
    // Define valid trip statuses and their expected categories
    const upcomingStatuses = ['scheduled', 'pending'];
    const ongoingStatuses = ['in_progress', 'started'];
    const completedStatuses = ['completed', 'cancelled'];
    
    // Arbitrary for generating trips with specific status
    const tripWithStatusArb = (status) => fc.record({
      _id: fc.uuid(),
      tripId: fc.string({ minLength: 6, maxLength: 10 }),
      status: fc.constant(status),
      source: fc.record({
        address: fc.string({ minLength: 1 }),
        coordinates: fc.record({
          lat: fc.double({ min: -90, max: 90, noNaN: true }),
          lng: fc.double({ min: -180, max: 180, noNaN: true }),
        }),
      }),
      destination: fc.record({
        address: fc.string({ minLength: 1 }),
        coordinates: fc.record({
          lat: fc.double({ min: -90, max: 90, noNaN: true }),
          lng: fc.double({ min: -180, max: 180, noNaN: true }),
        }),
      }),
      scheduledAt: fc.integer({ min: 1577836800000, max: 1924905600000 }) // 2020-01-01 to 2030-12-31
        .map(ts => new Date(ts).toISOString()),
      availableSeats: fc.integer({ min: 1, max: 6 }),
      farePerSeat: fc.integer({ min: 100, max: 5000 }),
    });

    // Arbitrary for generating a list of trips with mixed statuses
    const mixedTripsArb = fc.tuple(
      fc.array(tripWithStatusArb('scheduled'), { minLength: 0, maxLength: 5 }),
      fc.array(tripWithStatusArb('pending'), { minLength: 0, maxLength: 5 }),
      fc.array(tripWithStatusArb('in_progress'), { minLength: 0, maxLength: 5 }),
      fc.array(tripWithStatusArb('started'), { minLength: 0, maxLength: 5 }),
      fc.array(tripWithStatusArb('completed'), { minLength: 0, maxLength: 5 }),
      fc.array(tripWithStatusArb('cancelled'), { minLength: 0, maxLength: 5 }),
    ).map(([scheduled, pending, inProgress, started, completed, cancelled]) => 
      [...scheduled, ...pending, ...inProgress, ...started, ...completed, ...cancelled]
    );

    it('should categorize scheduled trips as upcoming', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(...upcomingStatuses),
          (status) => {
            const category = getTripCategory(status);
            expect(category).toBe(TRIP_STATUS_CATEGORIES.UPCOMING);
            return category === TRIP_STATUS_CATEGORIES.UPCOMING;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should categorize in_progress/started trips as ongoing', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(...ongoingStatuses),
          (status) => {
            const category = getTripCategory(status);
            expect(category).toBe(TRIP_STATUS_CATEGORIES.ONGOING);
            return category === TRIP_STATUS_CATEGORIES.ONGOING;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should categorize completed/cancelled trips as completed', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(...completedStatuses),
          (status) => {
            const category = getTripCategory(status);
            expect(category).toBe(TRIP_STATUS_CATEGORIES.COMPLETED);
            return category === TRIP_STATUS_CATEGORIES.COMPLETED;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should filter trips by upcoming category returning only scheduled/pending trips', () => {
      fc.assert(
        fc.property(
          mixedTripsArb,
          (trips) => {
            const filtered = filterTripsByCategory(trips, TRIP_STATUS_CATEGORIES.UPCOMING);
            
            // All filtered trips should have upcoming status
            const allUpcoming = filtered.every(trip => 
              upcomingStatuses.includes(trip.status)
            );
            expect(allUpcoming).toBe(true);
            
            // Count should match expected
            const expectedCount = trips.filter(t => upcomingStatuses.includes(t.status)).length;
            expect(filtered.length).toBe(expectedCount);
            
            return allUpcoming && filtered.length === expectedCount;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should filter trips by ongoing category returning only in_progress/started trips', () => {
      fc.assert(
        fc.property(
          mixedTripsArb,
          (trips) => {
            const filtered = filterTripsByCategory(trips, TRIP_STATUS_CATEGORIES.ONGOING);
            
            // All filtered trips should have ongoing status
            const allOngoing = filtered.every(trip => 
              ongoingStatuses.includes(trip.status)
            );
            expect(allOngoing).toBe(true);
            
            // Count should match expected
            const expectedCount = trips.filter(t => ongoingStatuses.includes(t.status)).length;
            expect(filtered.length).toBe(expectedCount);
            
            return allOngoing && filtered.length === expectedCount;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should filter trips by completed category returning only completed/cancelled trips', () => {
      fc.assert(
        fc.property(
          mixedTripsArb,
          (trips) => {
            const filtered = filterTripsByCategory(trips, TRIP_STATUS_CATEGORIES.COMPLETED);
            
            // All filtered trips should have completed status
            const allCompleted = filtered.every(trip => 
              completedStatuses.includes(trip.status)
            );
            expect(allCompleted).toBe(true);
            
            // Count should match expected
            const expectedCount = trips.filter(t => completedStatuses.includes(t.status)).length;
            expect(filtered.length).toBe(expectedCount);
            
            return allCompleted && filtered.length === expectedCount;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return empty array when filtering null or undefined trips', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(TRIP_STATUS_CATEGORIES.UPCOMING, TRIP_STATUS_CATEGORIES.ONGOING, TRIP_STATUS_CATEGORIES.COMPLETED),
          (category) => {
            const filteredNull = filterTripsByCategory(null, category);
            const filteredUndefined = filterTripsByCategory(undefined, category);
            
            expect(filteredNull).toEqual([]);
            expect(filteredUndefined).toEqual([]);
            
            return filteredNull.length === 0 && filteredUndefined.length === 0;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should preserve trip data integrity after filtering', () => {
      fc.assert(
        fc.property(
          mixedTripsArb,
          fc.constantFrom(TRIP_STATUS_CATEGORIES.UPCOMING, TRIP_STATUS_CATEGORIES.ONGOING, TRIP_STATUS_CATEGORIES.COMPLETED),
          (trips, category) => {
            const filtered = filterTripsByCategory(trips, category);
            
            // Each filtered trip should exist in original array with same data
            const allPreserved = filtered.every(filteredTrip => 
              trips.some(originalTrip => 
                originalTrip._id === filteredTrip._id &&
                originalTrip.status === filteredTrip.status &&
                originalTrip.farePerSeat === filteredTrip.farePerSeat
              )
            );
            
            expect(allPreserved).toBe(true);
            return allPreserved;
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});


describe('PIN Validation Properties', () => {
  /**
   * **Feature: mobile-app-react-native, Property 11: PIN Validation Format**
   * **Validates: Requirements 5.4**
   * 
   * For any PIN validation attempt, a 4-digit numeric string matching the booking PIN
   * should return valid=true, and any other input should return valid=false.
   */
  describe('Property 11: PIN Validation Format', () => {
    // Arbitrary for generating valid 4-digit PINs (0000-9999)
    const validPINArb = fc.integer({ min: 0, max: 9999 }).map(n => n.toString().padStart(4, '0'));
    
    // Arbitrary for generating invalid PINs (wrong length or non-numeric)
    const invalidPINArb = fc.oneof(
      // Too short (1-3 digits)
      fc.integer({ min: 0, max: 999 }).map(n => n.toString()),
      // Too long (5+ digits)
      fc.integer({ min: 10000, max: 9999999 }).map(n => n.toString()),
      // Contains non-numeric characters (4 chars but not all digits)
      fc.tuple(
        fc.integer({ min: 0, max: 99 }),
        fc.constantFrom('a', 'b', 'x', 'A', 'B', '#', '@', '!', ' ')
      ).map(([num, char]) => num.toString().padStart(2, '0') + char + char),
      // Empty string
      fc.constant(''),
      // Whitespace
      fc.constant('    '),
      // Letters only (4 characters)
      fc.array(fc.constantFrom('a', 'b', 'c', 'd'), { minLength: 4, maxLength: 4 }).map(arr => arr.join(''))
    );

    it('should return true for any valid 4-digit numeric PIN format', () => {
      fc.assert(
        fc.property(
          validPINArb,
          (pin) => {
            const isValid = validatePINFormat(pin);
            expect(isValid).toBe(true);
            return isValid === true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return false for any invalid PIN format', () => {
      fc.assert(
        fc.property(
          invalidPINArb,
          (pin) => {
            const isValid = validatePINFormat(pin);
            expect(isValid).toBe(false);
            return isValid === false;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return false for non-string inputs', () => {
      fc.assert(
        fc.property(
          fc.oneof(
            fc.integer(),
            fc.double({ noNaN: true }),
            fc.constant(null),
            fc.constant(undefined),
            fc.array(fc.string()),
            fc.object()
          ),
          (input) => {
            const isValid = validatePINFormat(input);
            expect(isValid).toBe(false);
            return isValid === false;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return true when input PIN matches expected PIN (both valid)', () => {
      fc.assert(
        fc.property(
          validPINArb,
          (pin) => {
            // Same PIN should match
            const isValid = validatePIN(pin, pin);
            expect(isValid).toBe(true);
            return isValid === true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return false when input PIN does not match expected PIN', () => {
      fc.assert(
        fc.property(
          validPINArb,
          validPINArb,
          (inputPin, expectedPin) => {
            // Only test when PINs are different
            fc.pre(inputPin !== expectedPin);
            
            const isValid = validatePIN(inputPin, expectedPin);
            expect(isValid).toBe(false);
            return isValid === false;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return false when input PIN is invalid format even if expected PIN is valid', () => {
      fc.assert(
        fc.property(
          invalidPINArb,
          validPINArb,
          (inputPin, expectedPin) => {
            const isValid = validatePIN(inputPin, expectedPin);
            expect(isValid).toBe(false);
            return isValid === false;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return false when expected PIN is invalid format even if input PIN is valid', () => {
      fc.assert(
        fc.property(
          validPINArb,
          invalidPINArb,
          (inputPin, expectedPin) => {
            const isValid = validatePIN(inputPin, expectedPin);
            expect(isValid).toBe(false);
            return isValid === false;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return false when both PINs are invalid format', () => {
      fc.assert(
        fc.property(
          invalidPINArb,
          invalidPINArb,
          (inputPin, expectedPin) => {
            const isValid = validatePIN(inputPin, expectedPin);
            expect(isValid).toBe(false);
            return isValid === false;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should be case-insensitive for numeric strings (digits only)', () => {
      // This test verifies that PIN validation only accepts digits
      fc.assert(
        fc.property(
          validPINArb,
          (pin) => {
            // A valid PIN should only contain digits 0-9
            const allDigits = /^\d{4}$/.test(pin);
            const isValid = validatePINFormat(pin);
            expect(isValid).toBe(allDigits);
            return isValid === allDigits;
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
