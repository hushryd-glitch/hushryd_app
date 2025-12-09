/**
 * Search Property-Based Tests
 * 
 * Tests for search results completeness.
 * **Feature: mobile-app-react-native, Property 5: Search Results Completeness**
 * **Validates: Requirements 3.3**
 */

const fc = require('fast-check');
const { 
  extractRideDisplayData, 
  validateRideDisplayData 
} = require('../../src/services/search/rideDisplayUtils');

// Helper to generate valid ISO date strings
const validISODateArbitrary = fc.integer({ 
  min: new Date('2020-01-01').getTime(), 
  max: new Date('2030-12-31').getTime() 
}).map(timestamp => new Date(timestamp).toISOString());

describe('Search Results Properties', () => {
  /**
   * **Feature: mobile-app-react-native, Property 5: Search Results Completeness**
   * **Validates: Requirements 3.3**
   * 
   * For any search result ride object, the rendered display should include
   * driver name, vehicle type, departure time, available seats, and fare per seat.
   */
  it('should extract all required display fields from any valid ride object', () => {
    // Generator for valid ride objects
    const rideArbitrary = fc.record({
      id: fc.uuid(),
      tripId: fc.string({ minLength: 1, maxLength: 20 }),
      driver: fc.record({
        name: fc.string({ minLength: 1, maxLength: 100 }),
        photo: fc.option(fc.webUrl(), { nil: null }),
        rating: fc.double({ min: 0, max: 5, noNaN: true }),
        totalTrips: fc.integer({ min: 0, max: 10000 }),
        verified: fc.boolean(),
      }),
      vehicle: fc.record({
        type: fc.constantFrom('sedan', 'suv', 'hatchback', 'premium'),
        make: fc.string({ minLength: 1, maxLength: 50 }),
        model: fc.string({ minLength: 1, maxLength: 50 }),
        color: fc.string({ minLength: 1, maxLength: 30 }),
      }),
      departureTime: validISODateArbitrary,
      availableSeats: fc.integer({ min: 0, max: 10 }),
      farePerSeat: fc.integer({ min: 1, max: 100000 }),
    });

    fc.assert(
      fc.property(rideArbitrary, (ride) => {
        const validation = validateRideDisplayData(ride);
        
        // All required fields must be present - validation should pass
        return validation.isValid === true && validation.missingFields.length === 0;
      }),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: mobile-app-react-native, Property 5: Search Results Completeness**
   * **Validates: Requirements 3.3**
   * 
   * Extracted display data should match the original ride data.
   */
  it('should preserve original values in extracted display data', () => {
    const rideArbitrary = fc.record({
      id: fc.uuid(),
      driver: fc.record({
        name: fc.string({ minLength: 1, maxLength: 100 }),
        rating: fc.double({ min: 0, max: 5, noNaN: true }),
      }),
      vehicle: fc.record({
        type: fc.constantFrom('sedan', 'suv', 'hatchback', 'premium'),
        make: fc.string({ minLength: 1, maxLength: 50 }),
        model: fc.string({ minLength: 1, maxLength: 50 }),
      }),
      departureTime: validISODateArbitrary,
      availableSeats: fc.integer({ min: 0, max: 10 }),
      farePerSeat: fc.integer({ min: 1, max: 100000 }),
    });

    fc.assert(
      fc.property(rideArbitrary, (ride) => {
        const displayData = extractRideDisplayData(ride);
        
        // Values should match original
        return (
          displayData.driverName === ride.driver.name &&
          displayData.vehicleType === ride.vehicle.type &&
          displayData.departureTime === ride.departureTime &&
          displayData.availableSeats === ride.availableSeats &&
          displayData.farePerSeat === ride.farePerSeat
        );
      }),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: mobile-app-react-native, Property 5: Search Results Completeness**
   * **Validates: Requirements 3.3**
   * 
   * When fare field is used instead of farePerSeat, it should still be extracted.
   */
  it('should fallback to fare field when farePerSeat is not present', () => {
    const rideArbitrary = fc.record({
      id: fc.uuid(),
      driver: fc.record({
        name: fc.string({ minLength: 1, maxLength: 100 }),
      }),
      vehicle: fc.record({
        type: fc.constantFrom('sedan', 'suv', 'hatchback', 'premium'),
      }),
      departureTime: validISODateArbitrary,
      availableSeats: fc.integer({ min: 0, max: 10 }),
      fare: fc.integer({ min: 1, max: 100000 }),
    });

    fc.assert(
      fc.property(rideArbitrary, (ride) => {
        const displayData = extractRideDisplayData(ride);
        
        // Should fallback to fare when farePerSeat is not present
        return displayData.farePerSeat === ride.fare;
      }),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: mobile-app-react-native, Property 5: Search Results Completeness**
   * **Validates: Requirements 3.3**
   * 
   * Validation should correctly identify missing fields in incomplete ride objects.
   */
  it('should identify missing fields in incomplete ride objects', () => {
    // Generator for incomplete ride objects (missing some required fields)
    const incompleteRideArbitrary = fc.oneof(
      // Missing driver
      fc.record({
        id: fc.uuid(),
        vehicle: fc.record({
          type: fc.constantFrom('sedan', 'suv', 'hatchback', 'premium'),
        }),
        departureTime: validISODateArbitrary,
        availableSeats: fc.integer({ min: 0, max: 10 }),
        farePerSeat: fc.integer({ min: 1, max: 100000 }),
      }),
      // Missing vehicle
      fc.record({
        id: fc.uuid(),
        driver: fc.record({
          name: fc.string({ minLength: 1, maxLength: 100 }),
        }),
        departureTime: validISODateArbitrary,
        availableSeats: fc.integer({ min: 0, max: 10 }),
        farePerSeat: fc.integer({ min: 1, max: 100000 }),
      }),
      // Missing departureTime
      fc.record({
        id: fc.uuid(),
        driver: fc.record({
          name: fc.string({ minLength: 1, maxLength: 100 }),
        }),
        vehicle: fc.record({
          type: fc.constantFrom('sedan', 'suv', 'hatchback', 'premium'),
        }),
        availableSeats: fc.integer({ min: 0, max: 10 }),
        farePerSeat: fc.integer({ min: 1, max: 100000 }),
      })
    );

    fc.assert(
      fc.property(incompleteRideArbitrary, (ride) => {
        const validation = validateRideDisplayData(ride);
        
        // Validation should fail for incomplete rides
        return validation.isValid === false && validation.missingFields.length > 0;
      }),
      { numRuns: 100 }
    );
  });
});
