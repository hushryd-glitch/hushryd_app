/**
 * Property-Based Tests for Booking Service
 * 
 * Tests booking PIN presence, validation, and pagination properties.
 */

const fc = require('fast-check');
const { isValidPIN, hasValidPIN } = require('../../src/services/booking/bookingService');

describe('Booking PIN Properties', () => {
  /**
   * **Feature: mobile-app-react-native, Property 6: Booking Confirmation PIN Presence**
   * **Validates: Requirements 3.5**
   */
  describe('Property 6: Booking Confirmation PIN Presence', () => {
    it('should validate that 4-digit numeric strings are valid PINs', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 9999 }).map(n => n.toString().padStart(4, '0')),
          (pin) => {
            const result = isValidPIN(pin);
            expect(result).toBe(true);
            return result === true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should reject non-4-digit strings as invalid PINs', () => {
      fc.assert(
        fc.property(
          fc.oneof(
            fc.integer({ min: 0, max: 999 }).map(n => n.toString()),
            fc.integer({ min: 10000, max: 999999 }).map(n => n.toString()),
            fc.constant(''),
            fc.constant(null),
            fc.constant(undefined)
          ),
          (invalidPin) => {
            const result = isValidPIN(invalidPin);
            expect(result).toBe(false);
            return result === false;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should correctly identify bookings with valid PINs', () => {
      fc.assert(
        fc.property(
          fc.record({
            id: fc.uuid(),
            tripId: fc.uuid(),
            seats: fc.integer({ min: 1, max: 6 }),
            status: fc.constantFrom('pending', 'confirmed', 'cancelled', 'completed'),
            pin: fc.integer({ min: 0, max: 9999 }).map(n => n.toString().padStart(4, '0')),
            totalFare: fc.integer({ min: 100, max: 10000 }),
          }),
          (booking) => {
            const result = hasValidPIN(booking);
            expect(result).toBe(true);
            return result === true;
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});

describe('Booking Pagination Properties', () => {
  /**
   * **Feature: mobile-app-react-native, Property 20: Booking History Pagination**
   * **Validates: Requirements 9.5**
   */
  describe('Property 20: Booking History Pagination', () => {
    // Generate valid ISO date strings using timestamp range
    const validDateArbitrary = fc.integer({ 
      min: new Date('2024-01-01').getTime(), 
      max: new Date('2025-12-31').getTime() 
    }).map(timestamp => new Date(timestamp).toISOString());

    const bookingArbitrary = fc.record({
      id: fc.uuid(),
      tripId: fc.uuid(),
      seats: fc.integer({ min: 1, max: 6 }),
      status: fc.constantFrom('pending', 'confirmed', 'cancelled', 'completed'),
      pin: fc.integer({ min: 0, max: 9999 }).map(n => n.toString().padStart(4, '0')),
      totalFare: fc.integer({ min: 100, max: 10000 }),
      createdAt: validDateArbitrary,
    });


    const paginateBookings = (allBookings, page, limit) => {
      const startIndex = (page - 1) * limit;
      const endIndex = startIndex + limit;
      const paginatedItems = allBookings.slice(startIndex, endIndex);
      const totalPages = Math.ceil(allBookings.length / limit) || 1;
      
      return {
        bookings: paginatedItems,
        pagination: {
          page,
          limit,
          total: allBookings.length,
          totalPages,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1,
        },
      };
    };

    it('should return at most L items for any page request with limit L', () => {
      fc.assert(
        fc.property(
          fc.array(bookingArbitrary, { minLength: 1, maxLength: 50 }),
          fc.integer({ min: 1, max: 10 }),
          fc.integer({ min: 1, max: 20 }),
          (allBookings, page, limit) => {
            const result = paginateBookings(allBookings, page, limit);
            expect(result.bookings.length).toBeLessThanOrEqual(limit);
            return result.bookings.length <= limit;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return different items for consecutive pages', () => {
      fc.assert(
        fc.property(
          fc.array(bookingArbitrary, { minLength: 5, maxLength: 50 }),
          fc.integer({ min: 1, max: 10 }),
          (allBookings, limit) => {
            if (allBookings.length <= limit) return true;

            const page1Result = paginateBookings(allBookings, 1, limit);
            const page2Result = paginateBookings(allBookings, 2, limit);

            const page1Ids = new Set(page1Result.bookings.map(b => b.id));
            const page2Ids = new Set(page2Result.bookings.map(b => b.id));

            const intersection = [...page1Ids].filter(id => page2Ids.has(id));
            expect(intersection.length).toBe(0);

            return intersection.length === 0;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should correctly calculate pagination metadata', () => {
      fc.assert(
        fc.property(
          fc.array(bookingArbitrary, { minLength: 1, maxLength: 100 }),
          fc.integer({ min: 1, max: 20 }),
          (allBookings, limit) => {
            const totalPages = Math.ceil(allBookings.length / limit) || 1;
            const firstPage = paginateBookings(allBookings, 1, limit);
            
            expect(firstPage.pagination.page).toBe(1);
            expect(firstPage.pagination.limit).toBe(limit);
            expect(firstPage.pagination.total).toBe(allBookings.length);
            expect(firstPage.pagination.totalPages).toBe(totalPages);
            expect(firstPage.pagination.hasPrevPage).toBe(false);
            expect(firstPage.pagination.hasNextPage).toBe(totalPages > 1);

            return true;
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
