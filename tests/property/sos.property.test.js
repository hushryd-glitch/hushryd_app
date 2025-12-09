/**
 * Property-Based Tests for SOS Service
 * 
 * Tests SOS payload completeness and validation.
 * **Feature: mobile-app-react-native, Property 16: SOS Payload Completeness**
 * **Validates: Requirements 8.1, 8.2**
 */

const fc = require('fast-check');

/**
 * @typedef {Object} Coordinates
 * @property {number} lat
 * @property {number} lng
 */

/**
 * @typedef {Object} SOSPayload
 * @property {Coordinates} coordinates - GPS coordinates
 * @property {string} timestamp - ISO timestamp
 * @property {string} [tripId] - Trip ID if in active trip
 * @property {string} [bookingId] - Booking ID if passenger
 * @property {number} [accuracy] - Location accuracy in meters
 */

/**
 * Validate SOS payload completeness
 * Checks that all required fields are present and valid
 * @param {SOSPayload} payload - SOS payload to validate
 * @returns {boolean} Whether payload is complete
 */
const validateSOSPayload = (payload) => {
  if (!payload) return false;
  
  // Must have coordinates
  if (!payload.coordinates) return false;
  if (typeof payload.coordinates.lat !== 'number') return false;
  if (typeof payload.coordinates.lng !== 'number') return false;
  
  // Reject NaN values
  if (Number.isNaN(payload.coordinates.lat)) return false;
  if (Number.isNaN(payload.coordinates.lng)) return false;
  
  // Must have timestamp
  if (!payload.timestamp) return false;
  if (typeof payload.timestamp !== 'string') return false;
  
  // Validate coordinate ranges
  if (payload.coordinates.lat < -90 || payload.coordinates.lat > 90) return false;
  if (payload.coordinates.lng < -180 || payload.coordinates.lng > 180) return false;
  
  // Validate timestamp is a valid ISO string
  const date = new Date(payload.timestamp);
  if (isNaN(date.getTime())) return false;
  
  return true;
};

/**
 * Build SOS payload from location data
 * @param {Object} locationData - Location data with coordinates and accuracy
 * @param {string} [tripId] - Trip ID if in active trip
 * @param {string} [bookingId] - Booking ID if passenger
 * @returns {SOSPayload|null}
 */
const buildSOSPayload = (locationData, tripId = null, bookingId = null) => {
  if (!locationData || !locationData.coordinates) {
    return null;
  }

  const payload = {
    coordinates: locationData.coordinates,
    timestamp: new Date().toISOString(),
    accuracy: locationData.accuracy,
  };

  // Include tripId if provided (in active trip)
  if (tripId) {
    payload.tripId = tripId;
  }

  // Include bookingId if provided (passenger)
  if (bookingId) {
    payload.bookingId = bookingId;
  }

  return payload;
};

/**
 * Check if SOS payload contains all required fields for backend
 * @param {SOSPayload} payload - SOS payload
 * @returns {Object} Validation result with missing fields
 */
const checkPayloadCompleteness = (payload) => {
  const result = {
    isComplete: true,
    hasCoordinates: false,
    hasTimestamp: false,
    hasTripId: false,
    missingFields: [],
  };

  if (!payload) {
    result.isComplete = false;
    result.missingFields.push('payload');
    return result;
  }

  // Check coordinates
  if (payload.coordinates && 
      typeof payload.coordinates.lat === 'number' && 
      typeof payload.coordinates.lng === 'number') {
    result.hasCoordinates = true;
  } else {
    result.isComplete = false;
    result.missingFields.push('coordinates');
  }

  // Check timestamp
  if (payload.timestamp && typeof payload.timestamp === 'string') {
    result.hasTimestamp = true;
  } else {
    result.isComplete = false;
    result.missingFields.push('timestamp');
  }

  // Check tripId (optional but tracked)
  if (payload.tripId) {
    result.hasTripId = true;
  }

  return result;
};

// ============ GENERATORS ============

// Valid latitude: -90 to 90
const latitudeArbitrary = fc.double({ min: -90, max: 90, noNaN: true });

// Valid longitude: -180 to 180
const longitudeArbitrary = fc.double({ min: -180, max: 180, noNaN: true });

// Coordinates generator
const coordinatesArbitrary = fc.record({
  lat: latitudeArbitrary,
  lng: longitudeArbitrary,
});

// Invalid coordinates (out of range)
const invalidLatitudeArbitrary = fc.oneof(
  fc.double({ min: 91, max: 1000, noNaN: true }),
  fc.double({ min: -1000, max: -91, noNaN: true })
);

const invalidLongitudeArbitrary = fc.oneof(
  fc.double({ min: 181, max: 1000, noNaN: true }),
  fc.double({ min: -1000, max: -181, noNaN: true })
);

// Location data generator (simulates expo-location response)
const locationDataArbitrary = fc.record({
  coordinates: coordinatesArbitrary,
  accuracy: fc.double({ min: 1, max: 100, noNaN: true }),
});

// Trip ID generator
const tripIdArbitrary = fc.option(fc.uuid());

// Booking ID generator
const bookingIdArbitrary = fc.option(fc.uuid());

// Valid ISO timestamp generator
const validTimestampArbitrary = fc.date({
  min: new Date('2020-01-01T00:00:00.000Z'),
  max: new Date('2030-12-31T23:59:59.999Z'),
}).filter(d => !isNaN(d.getTime())).map(d => d.toISOString());

// Complete SOS payload generator
const sosPayloadArbitrary = fc.record({
  coordinates: coordinatesArbitrary,
  timestamp: validTimestampArbitrary,
  accuracy: fc.option(fc.double({ min: 1, max: 100, noNaN: true })),
  tripId: tripIdArbitrary,
  bookingId: bookingIdArbitrary,
});

describe('SOS Service Property Tests', () => {
  describe('Property 16: SOS Payload Completeness', () => {
    /**
     * **Feature: mobile-app-react-native, Property 16: SOS Payload Completeness**
     * **Validates: Requirements 8.1, 8.2**
     * 
     * For any SOS trigger event, the payload sent to backend should contain
     * current GPS coordinates, timestamp, and trip ID (if in active trip).
     */

    it('SOS payload always contains GPS coordinates and timestamp', () => {
      fc.assert(
        fc.property(
          locationDataArbitrary,
          tripIdArbitrary,
          bookingIdArbitrary,
          (locationData, tripId, bookingId) => {
            const payload = buildSOSPayload(locationData, tripId, bookingId);
            
            // Payload should be created
            expect(payload).not.toBeNull();
            
            // Must have coordinates
            expect(payload.coordinates).toBeDefined();
            expect(typeof payload.coordinates.lat).toBe('number');
            expect(typeof payload.coordinates.lng).toBe('number');
            
            // Must have timestamp
            expect(payload.timestamp).toBeDefined();
            expect(typeof payload.timestamp).toBe('string');
            
            // Timestamp should be valid ISO string
            const date = new Date(payload.timestamp);
            expect(isNaN(date.getTime())).toBe(false);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('SOS payload includes tripId when in active trip', () => {
      fc.assert(
        fc.property(
          locationDataArbitrary,
          fc.uuid(), // Always provide a tripId
          (locationData, tripId) => {
            const payload = buildSOSPayload(locationData, tripId, null);
            
            // Payload should contain the tripId
            expect(payload.tripId).toBe(tripId);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('SOS payload includes bookingId when provided', () => {
      fc.assert(
        fc.property(
          locationDataArbitrary,
          fc.uuid(), // tripId
          fc.uuid(), // bookingId
          (locationData, tripId, bookingId) => {
            const payload = buildSOSPayload(locationData, tripId, bookingId);
            
            // Payload should contain both IDs
            expect(payload.tripId).toBe(tripId);
            expect(payload.bookingId).toBe(bookingId);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('SOS payload coordinates are within valid ranges', () => {
      fc.assert(
        fc.property(sosPayloadArbitrary, (payload) => {
          if (validateSOSPayload(payload)) {
            // Latitude must be between -90 and 90
            expect(payload.coordinates.lat).toBeGreaterThanOrEqual(-90);
            expect(payload.coordinates.lat).toBeLessThanOrEqual(90);
            
            // Longitude must be between -180 and 180
            expect(payload.coordinates.lng).toBeGreaterThanOrEqual(-180);
            expect(payload.coordinates.lng).toBeLessThanOrEqual(180);
          }
        }),
        { numRuns: 100 }
      );
    });

    it('validateSOSPayload rejects payloads with missing coordinates', () => {
      fc.assert(
        fc.property(validTimestampArbitrary, (timestamp) => {
          const payloadWithoutCoords = {
            timestamp,
            tripId: 'trip-123',
          };
          
          expect(validateSOSPayload(payloadWithoutCoords)).toBe(false);
        }),
        { numRuns: 100 }
      );
    });

    it('validateSOSPayload rejects payloads with missing timestamp', () => {
      fc.assert(
        fc.property(coordinatesArbitrary, (coordinates) => {
          const payloadWithoutTimestamp = {
            coordinates,
            tripId: 'trip-123',
          };
          
          expect(validateSOSPayload(payloadWithoutTimestamp)).toBe(false);
        }),
        { numRuns: 100 }
      );
    });

    it('validateSOSPayload rejects payloads with out-of-range latitude', () => {
      fc.assert(
        fc.property(
          invalidLatitudeArbitrary,
          longitudeArbitrary,
          validTimestampArbitrary,
          (lat, lng, timestamp) => {
            const payload = {
              coordinates: { lat, lng },
              timestamp,
            };
            
            expect(validateSOSPayload(payload)).toBe(false);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('validateSOSPayload rejects payloads with out-of-range longitude', () => {
      fc.assert(
        fc.property(
          latitudeArbitrary,
          invalidLongitudeArbitrary,
          validTimestampArbitrary,
          (lat, lng, timestamp) => {
            const payload = {
              coordinates: { lat, lng },
              timestamp,
            };
            
            expect(validateSOSPayload(payload)).toBe(false);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('validateSOSPayload accepts valid complete payloads', () => {
      fc.assert(
        fc.property(sosPayloadArbitrary, (payload) => {
          // All generated payloads should be valid
          expect(validateSOSPayload(payload)).toBe(true);
        }),
        { numRuns: 100 }
      );
    });

    it('checkPayloadCompleteness correctly identifies missing fields', () => {
      // Test null payload
      const nullResult = checkPayloadCompleteness(null);
      expect(nullResult.isComplete).toBe(false);
      expect(nullResult.missingFields).toContain('payload');
      
      // Test payload without coordinates
      const noCoords = checkPayloadCompleteness({
        timestamp: new Date().toISOString(),
      });
      expect(noCoords.isComplete).toBe(false);
      expect(noCoords.hasCoordinates).toBe(false);
      expect(noCoords.missingFields).toContain('coordinates');
      
      // Test payload without timestamp
      const noTimestamp = checkPayloadCompleteness({
        coordinates: { lat: 0, lng: 0 },
      });
      expect(noTimestamp.isComplete).toBe(false);
      expect(noTimestamp.hasTimestamp).toBe(false);
      expect(noTimestamp.missingFields).toContain('timestamp');
    });

    it('checkPayloadCompleteness tracks tripId presence', () => {
      fc.assert(
        fc.property(
          coordinatesArbitrary,
          validTimestampArbitrary,
          fc.uuid(),
          (coordinates, timestamp, tripId) => {
            const payloadWithTrip = {
              coordinates,
              timestamp,
              tripId,
            };
            
            const result = checkPayloadCompleteness(payloadWithTrip);
            expect(result.isComplete).toBe(true);
            expect(result.hasTripId).toBe(true);
            
            const payloadWithoutTrip = {
              coordinates,
              timestamp,
            };
            
            const resultNoTrip = checkPayloadCompleteness(payloadWithoutTrip);
            expect(resultNoTrip.isComplete).toBe(true);
            expect(resultNoTrip.hasTripId).toBe(false);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('buildSOSPayload returns null for invalid location data', () => {
      // Null location data
      expect(buildSOSPayload(null)).toBeNull();
      
      // Missing coordinates
      expect(buildSOSPayload({})).toBeNull();
      expect(buildSOSPayload({ accuracy: 10 })).toBeNull();
    });

    it('buildSOSPayload preserves accuracy when provided', () => {
      fc.assert(
        fc.property(locationDataArbitrary, (locationData) => {
          const payload = buildSOSPayload(locationData);
          
          expect(payload.accuracy).toBe(locationData.accuracy);
        }),
        { numRuns: 100 }
      );
    });
  });

  describe('SOS Payload Edge Cases', () => {
    it('handles boundary coordinate values', () => {
      // Test boundary values
      const boundaryPayloads = [
        { coordinates: { lat: 90, lng: 180 }, timestamp: new Date().toISOString() },
        { coordinates: { lat: -90, lng: -180 }, timestamp: new Date().toISOString() },
        { coordinates: { lat: 0, lng: 0 }, timestamp: new Date().toISOString() },
        { coordinates: { lat: 90, lng: -180 }, timestamp: new Date().toISOString() },
        { coordinates: { lat: -90, lng: 180 }, timestamp: new Date().toISOString() },
      ];
      
      boundaryPayloads.forEach(payload => {
        expect(validateSOSPayload(payload)).toBe(true);
      });
    });

    it('rejects NaN coordinate values', () => {
      const nanPayloads = [
        { coordinates: { lat: NaN, lng: 0 }, timestamp: new Date().toISOString() },
        { coordinates: { lat: 0, lng: NaN }, timestamp: new Date().toISOString() },
        { coordinates: { lat: NaN, lng: NaN }, timestamp: new Date().toISOString() },
      ];
      
      nanPayloads.forEach(payload => {
        expect(validateSOSPayload(payload)).toBe(false);
      });
    });

    it('rejects non-numeric coordinate values', () => {
      const invalidPayloads = [
        { coordinates: { lat: '0', lng: 0 }, timestamp: new Date().toISOString() },
        { coordinates: { lat: 0, lng: '0' }, timestamp: new Date().toISOString() },
        { coordinates: { lat: null, lng: 0 }, timestamp: new Date().toISOString() },
        { coordinates: { lat: undefined, lng: 0 }, timestamp: new Date().toISOString() },
      ];
      
      invalidPayloads.forEach(payload => {
        expect(validateSOSPayload(payload)).toBe(false);
      });
    });

    it('rejects invalid timestamp formats', () => {
      const invalidTimestamps = [
        { coordinates: { lat: 0, lng: 0 }, timestamp: 'not-a-date' },
        { coordinates: { lat: 0, lng: 0 }, timestamp: '' },
        { coordinates: { lat: 0, lng: 0 }, timestamp: 123456789 },
        { coordinates: { lat: 0, lng: 0 }, timestamp: null },
      ];
      
      invalidTimestamps.forEach(payload => {
        expect(validateSOSPayload(payload)).toBe(false);
      });
    });
  });
});
