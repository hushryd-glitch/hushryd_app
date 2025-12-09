/**
 * Notification Utilities for HushRyd Mobile App
 * 
 * Pure utility functions for notification parsing and deep linking.
 * These functions are separated from the main service for easier testing.
 * Requirements: 7.2, 7.3
 */

/**
 * @typedef {Object} NotificationData
 * @property {'booking_update'|'trip_update'|'sos_alert'|'payment'|'general'} type
 * @property {string} resourceId
 * @property {string} [action]
 */

/**
 * @typedef {Object} ParsedNotification
 * @property {string} title
 * @property {string} body
 * @property {NotificationData} data
 * @property {string} id
 */

/**
 * Parse notification payload from push notification
 * @param {Object} notification - Raw notification object
 * @returns {ParsedNotification|null}
 */
const parseNotificationPayload = (notification) => {
  if (!notification) return null;

  try {
    const content = notification.request?.content || notification;
    const data = content.data || {};
    
    return {
      id: notification.request?.identifier || data.id || '',
      title: content.title || '',
      body: content.body || '',
      data: {
        type: data.type || 'general',
        resourceId: data.resourceId || data.bookingId || data.tripId || '',
        action: data.action || null,
      },
    };
  } catch (error) {
    console.error('Error parsing notification payload:', error);
    return null;
  }
};

/**
 * Map notification type to deep link path
 * @param {NotificationData} data - Notification data
 * @returns {string} Deep link path
 */
const getDeepLinkPath = (data) => {
  if (!data || !data.type) return '/';

  const { type, resourceId } = data;

  switch (type) {
    case 'booking_update':
      return resourceId ? `/track/${resourceId}` : '/bookings';
    case 'trip_update':
      return resourceId ? `/driver/trips/${resourceId}` : '/driver/trips';
    case 'sos_alert':
      return resourceId ? `/sos/active?alertId=${resourceId}` : '/sos/active';
    case 'payment':
      return resourceId ? `/payment/${resourceId}` : '/payments/history';
    case 'general':
    default:
      return '/';
  }
};

/**
 * Validate notification data structure
 * @param {Object} data - Notification data to validate
 * @returns {boolean}
 */
const isValidNotificationData = (data) => {
  if (!data || typeof data !== 'object') return false;
  
  const validTypes = ['booking_update', 'trip_update', 'sos_alert', 'payment', 'general'];
  return validTypes.includes(data.type);
};

/**
 * Get notification type display name
 * @param {string} type - Notification type
 * @returns {string}
 */
const getNotificationTypeDisplayName = (type) => {
  const displayNames = {
    'booking_update': 'Booking Update',
    'trip_update': 'Trip Update',
    'sos_alert': 'Emergency Alert',
    'payment': 'Payment',
    'general': 'Notification',
  };
  return displayNames[type] || 'Notification';
};

module.exports = {
  parseNotificationPayload,
  getDeepLinkPath,
  isValidNotificationData,
  getNotificationTypeDisplayName,
};
