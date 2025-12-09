/**
 * Property-Based Tests for Push Notification Service
 * 
 * Tests notification payload parsing and deep link mapping properties.
 */

const fc = require('fast-check');
const { parseNotificationPayload, getDeepLinkPath } = require('../../src/services/notifications/notificationUtils');

describe('Notification Payload Parsing Properties', () => {
  /**
   * **Feature: mobile-app-react-native, Property 15: Notification Payload Parsing**
   * **Validates: Requirements 7.2**
   */
  describe('Property 15: Notification Payload Parsing', () => {
    // Arbitrary for valid notification types
    const notificationTypeArbitrary = fc.constantFrom(
      'booking_update',
      'trip_update',
      'sos_alert',
      'payment',
      'general'
    );

    // Arbitrary for valid notification payload
    const notificationPayloadArbitrary = fc.record({
      request: fc.record({
        identifier: fc.uuid(),
        content: fc.record({
          title: fc.string({ minLength: 1, maxLength: 100 }),
          body: fc.string({ minLength: 1, maxLength: 500 }),
          data: fc.record({
            type: notificationTypeArbitrary,
            resourceId: fc.uuid(),
            bookingId: fc.option(fc.uuid(), { nil: undefined }),
            action: fc.option(fc.string({ minLength: 1, maxLength: 50 }), { nil: undefined }),
          }),
        }),
      }),
    });

    it('should parse notification payload with title, body, and data containing booking ID', () => {
      fc.assert(
        fc.property(
          notificationPayloadArbitrary,
          (notification) => {
            const parsed = parseNotificationPayload(notification);
            
            // Parsed notification should not be null
            expect(parsed).not.toBeNull();
            
            // Should contain title from content
            expect(parsed.title).toBe(notification.request.content.title);
            
            // Should contain body from content
            expect(parsed.body).toBe(notification.request.content.body);
            
            // Should contain data with correct type
            expect(parsed.data.type).toBe(notification.request.content.data.type);
            
            // Should contain resourceId
            expect(parsed.data.resourceId).toBe(notification.request.content.data.resourceId);
            
            return true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should extract booking ID from data when resourceId is not present', () => {
      fc.assert(
        fc.property(
          fc.record({
            request: fc.record({
              identifier: fc.uuid(),
              content: fc.record({
                title: fc.string({ minLength: 1, maxLength: 100 }),
                body: fc.string({ minLength: 1, maxLength: 500 }),
                data: fc.record({
                  type: fc.constant('booking_update'),
                  bookingId: fc.uuid(),
                }),
              }),
            }),
          }),
          (notification) => {
            const parsed = parseNotificationPayload(notification);
            
            expect(parsed).not.toBeNull();
            expect(parsed.data.resourceId).toBe(notification.request.content.data.bookingId);
            
            return true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return null for null or undefined notification', () => {
      expect(parseNotificationPayload(null)).toBeNull();
      expect(parseNotificationPayload(undefined)).toBeNull();
    });

    it('should handle notification with missing optional fields gracefully', () => {
      fc.assert(
        fc.property(
          fc.record({
            request: fc.record({
              identifier: fc.uuid(),
              content: fc.record({
                title: fc.string({ minLength: 1, maxLength: 100 }),
                body: fc.string({ minLength: 1, maxLength: 500 }),
                data: fc.constant({}),
              }),
            }),
          }),
          (notification) => {
            const parsed = parseNotificationPayload(notification);
            
            expect(parsed).not.toBeNull();
            expect(parsed.data.type).toBe('general');
            expect(parsed.data.resourceId).toBe('');
            
            return true;
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});

describe('Notification Deep Link Mapping Properties', () => {
  /**
   * **Feature: mobile-app-react-native, Property 14: Notification Deep Link Mapping**
   * **Validates: Requirements 7.3**
   */
  describe('Property 14: Notification Deep Link Mapping', () => {
    it('should map booking_update type to track screen with resourceId', () => {
      fc.assert(
        fc.property(
          fc.uuid(),
          (resourceId) => {
            const data = { type: 'booking_update', resourceId };
            const path = getDeepLinkPath(data);
            
            expect(path).toBe(`/track/${resourceId}`);
            return path === `/track/${resourceId}`;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should map booking_update without resourceId to bookings screen', () => {
      const data = { type: 'booking_update', resourceId: '' };
      const path = getDeepLinkPath(data);
      expect(path).toBe('/bookings');
    });

    it('should map trip_update type to driver trips screen with resourceId', () => {
      fc.assert(
        fc.property(
          fc.uuid(),
          (resourceId) => {
            const data = { type: 'trip_update', resourceId };
            const path = getDeepLinkPath(data);
            
            expect(path).toBe(`/driver/trips/${resourceId}`);
            return path === `/driver/trips/${resourceId}`;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should map trip_update without resourceId to driver trips list', () => {
      const data = { type: 'trip_update', resourceId: '' };
      const path = getDeepLinkPath(data);
      expect(path).toBe('/driver/trips');
    });

    it('should map sos_alert type to SOS active screen with alertId', () => {
      fc.assert(
        fc.property(
          fc.uuid(),
          (resourceId) => {
            const data = { type: 'sos_alert', resourceId };
            const path = getDeepLinkPath(data);
            
            expect(path).toBe(`/sos/active?alertId=${resourceId}`);
            return path === `/sos/active?alertId=${resourceId}`;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should map sos_alert without resourceId to SOS active screen', () => {
      const data = { type: 'sos_alert', resourceId: '' };
      const path = getDeepLinkPath(data);
      expect(path).toBe('/sos/active');
    });

    it('should map payment type to payment screen with resourceId', () => {
      fc.assert(
        fc.property(
          fc.uuid(),
          (resourceId) => {
            const data = { type: 'payment', resourceId };
            const path = getDeepLinkPath(data);
            
            expect(path).toBe(`/payment/${resourceId}`);
            return path === `/payment/${resourceId}`;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should map payment without resourceId to payments history', () => {
      const data = { type: 'payment', resourceId: '' };
      const path = getDeepLinkPath(data);
      expect(path).toBe('/payments/history');
    });

    it('should map general type to home screen', () => {
      fc.assert(
        fc.property(
          fc.option(fc.uuid(), { nil: '' }),
          (resourceId) => {
            const data = { type: 'general', resourceId: resourceId || '' };
            const path = getDeepLinkPath(data);
            
            expect(path).toBe('/');
            return path === '/';
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return home path for null or undefined data', () => {
      expect(getDeepLinkPath(null)).toBe('/');
      expect(getDeepLinkPath(undefined)).toBe('/');
      expect(getDeepLinkPath({})).toBe('/');
    });

    it('should map any notification type with resourceId to correct screen path', () => {
      const typeToPathMap = {
        'booking_update': (id) => id ? `/track/${id}` : '/bookings',
        'trip_update': (id) => id ? `/driver/trips/${id}` : '/driver/trips',
        'sos_alert': (id) => id ? `/sos/active?alertId=${id}` : '/sos/active',
        'payment': (id) => id ? `/payment/${id}` : '/payments/history',
        'general': () => '/',
      };

      fc.assert(
        fc.property(
          fc.constantFrom('booking_update', 'trip_update', 'sos_alert', 'payment', 'general'),
          fc.uuid(),
          (type, resourceId) => {
            const data = { type, resourceId };
            const path = getDeepLinkPath(data);
            const expectedPath = typeToPathMap[type](resourceId);
            
            expect(path).toBe(expectedPath);
            return path === expectedPath;
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
