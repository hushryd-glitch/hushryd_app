/**
 * API Service Property-Based Tests
 * 
 * Tests for API parameter formatting and error handling.
 */

const fc = require('fast-check');
const { formatSearchParams } = require('../../src/services/api/client');

describe('API Parameter Formatting Properties', () => {
  /**
   * **Feature: mobile-app-react-native, Property 4: Search API Parameter Formatting**
   * **Validates: Requirements 3.2**
   * 
   * For any search parameters with source/destination coordinates and filters,
   * the API request should include all non-null parameters in the correct format.
   */
  it('should include all non-null parameters in formatted output', () => {
    fc.assert(
      fc.property(
        fc.record({
          from: fc.option(fc.string({ minLength: 1 }), { nil: undefined }),
          to: fc.option(fc.string({ minLength: 1 }), { nil: undefined }),
          sourceCoords: fc.option(
            fc.record({
              lat: fc.double({ min: -90, max: 90, noNaN: true }),
              lng: fc.double({ min: -180, max: 180, noNaN: true }),
            }),
            { nil: undefined }
          ),
          destCoords: fc.option(
            fc.record({
              lat: fc.double({ min: -90, max: 90, noNaN: true }),
              lng: fc.double({ min: -180, max: 180, noNaN: true }),
            }),
            { nil: undefined }
          ),
          date: fc.option(
            fc.integer({ min: 1577836800000, max: 1924905600000 }) // 2020-01-01 to 2030-12-31
              .map(ts => new Date(ts).toISOString().split('T')[0]),
            { nil: undefined }
          ),
          seats: fc.option(fc.integer({ min: 1, max: 10 }), { nil: undefined }),
          vehicleType: fc.option(
            fc.constantFrom('sedan', 'suv', 'hatchback', 'premium'),
            { nil: undefined }
          ),
          maxFare: fc.option(fc.integer({ min: 100, max: 10000 }), { nil: undefined }),
          minRating: fc.option(fc.double({ min: 1, max: 5, noNaN: true }), { nil: undefined }),
          sortBy: fc.option(
            fc.constantFrom('departure', 'fare', 'rating'),
            { nil: undefined }
          ),
          sortOrder: fc.option(fc.constantFrom('asc', 'desc'), { nil: undefined }),
          page: fc.option(fc.integer({ min: 1, max: 100 }), { nil: undefined }),
          limit: fc.option(fc.integer({ min: 1, max: 50 }), { nil: undefined }),
        }),
        (params) => {
          const formatted = formatSearchParams(params);
          
          // Check that all non-null, non-undefined, non-empty values are included
          for (const [key, value] of Object.entries(params)) {
            if (value !== null && value !== undefined && value !== '') {
              if (key === 'sourceCoords' || key === 'destCoords') {
                // Coordinates should be flattened
                if (value.lat !== undefined && value.lng !== undefined) {
                  const latKey = `${key}Lat`;
                  const lngKey = `${key}Lng`;
                  if (formatted[latKey] !== value.lat) return false;
                  if (formatted[lngKey] !== value.lng) return false;
                }
              } else {
                if (formatted[key] !== value) return false;
              }
            }
          }
          
          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: mobile-app-react-native, Property 4: Search API Parameter Formatting**
   * **Validates: Requirements 3.2**
   * 
   * Null and undefined values should be excluded from formatted output.
   */
  it('should exclude null and undefined values from formatted output', () => {
    fc.assert(
      fc.property(
        fc.record({
          from: fc.option(fc.string({ minLength: 1 }), { nil: null }),
          to: fc.option(fc.string({ minLength: 1 }), { nil: undefined }),
          date: fc.constant(''),
          seats: fc.option(fc.integer({ min: 1, max: 10 }), { nil: null }),
        }),
        (params) => {
          const formatted = formatSearchParams(params);
          
          // Check that null, undefined, and empty string values are NOT included
          for (const [key, value] of Object.entries(params)) {
            if (value === null || value === undefined || value === '') {
              if (key in formatted) return false;
            }
          }
          
          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: mobile-app-react-native, Property 4: Search API Parameter Formatting**
   * **Validates: Requirements 3.2**
   * 
   * Coordinates should be properly flattened into separate lat/lng parameters.
   */
  it('should flatten coordinates into separate lat/lng parameters', () => {
    fc.assert(
      fc.property(
        fc.record({
          lat: fc.double({ min: -90, max: 90, noNaN: true }),
          lng: fc.double({ min: -180, max: 180, noNaN: true }),
        }),
        fc.record({
          lat: fc.double({ min: -90, max: 90, noNaN: true }),
          lng: fc.double({ min: -180, max: 180, noNaN: true }),
        }),
        (sourceCoords, destCoords) => {
          const params = { sourceCoords, destCoords };
          const formatted = formatSearchParams(params);
          
          // Source coordinates should be flattened
          if (formatted.sourceCoordsLat !== sourceCoords.lat) return false;
          if (formatted.sourceCoordsLng !== sourceCoords.lng) return false;
          
          // Dest coordinates should be flattened
          if (formatted.destCoordsLat !== destCoords.lat) return false;
          if (formatted.destCoordsLng !== destCoords.lng) return false;
          
          // Original coord objects should not be in output
          if ('sourceCoords' in formatted) return false;
          if ('destCoords' in formatted) return false;
          
          return true;
        }
      ),
      { numRuns: 100 }
    );
  });
});
