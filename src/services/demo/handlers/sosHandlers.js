/**
 * Mock SOS Handlers for Demo Mode
 * 
 * Handles SOS alert triggering, cancellation, and resolution.
 * Requirements: 8.1, 8.2, 8.5
 */

import demoStateManager from '../demoStateManager';
import { mockSuccess, mockError, registerGetHandler, registerPostHandler } from '../mockApiInterceptor';

// In-memory SOS alerts storage
let sosAlerts = new Map();
let sosIdCounter = 1;

/**
 * Generate a unique SOS alert ID
 * @returns {string} Unique SOS ID
 */
const generateSOSId = () => {
  const id = String(sosIdCounter++).padStart(6, '0');
  return `SOS-${Date.now()}-${id}`;
};

/**
 * Handle SOS trigger
 * Creates a new SOS alert with location data
 * @param {string} url - Request URL
 * @param {Object} data - SOS data
 * @returns {Object} Mock response with alert
 */
export const handleTriggerSOS = async (url, data) => {
  const { tripId, bookingId, location } = data;
  
  if (!location || !location.coordinates) {
    return mockError('Location is required for SOS', 'LOCATION_REQUIRED');
  }
  
  const user = demoStateManager.getCurrentUser();
  if (!user) {
    return mockError('Authentication required', 'AUTH_REQUIRED');
  }
  
  const alertId = generateSOSId();
  const now = new Date().toISOString();
  
  const sosAlert = {
    alertId,
    userId: user._id,
    userName: user.name,
    userPhone: user.phone,
    tripId: tripId || null,
    bookingId: bookingId || null,
    location: {
      coordinates: location.coordinates,
      timestamp: location.timestamp || now,
      accuracy: location.accuracy || 10,
    },
    status: 'active',
    createdAt: now,
    updatedAt: now,
    emergencyContacts: user.emergencyContacts || [
      { name: 'Emergency Contact 1', phone: '+919876543211', relationship: 'Family' },
      { name: 'Emergency Contact 2', phone: '+919876543212', relationship: 'Friend' },
    ],
  };
  
  // Store alert
  sosAlerts.set(alertId, sosAlert);
  
  console.log('[Demo SOS] Alert triggered:', alertId);
  
  return mockSuccess({
    alertId,
    status: 'active',
    emergencyContacts: sosAlert.emergencyContacts,
    message: 'SOS alert triggered. Emergency contacts have been notified.',
    timestamp: now,
  });
};


/**
 * Handle SOS cancellation
 * @param {string} url - Request URL
 * @param {Object} data - Cancellation data
 * @param {Array|string} match - URL match result
 * @returns {Object} Mock response
 */
export const handleCancelSOS = async (url, data, match) => {
  // Extract alert ID from URL
  let alertId;
  if (Array.isArray(match) && match[1]) {
    alertId = match[1];
  } else {
    const urlParts = url.split('/');
    alertId = urlParts[urlParts.length - 2];
  }
  
  if (!alertId) {
    return mockError('Alert ID is required', 'ALERT_ID_REQUIRED');
  }
  
  const alert = sosAlerts.get(alertId);
  if (!alert) {
    return mockError('SOS alert not found', 'ALERT_NOT_FOUND');
  }
  
  if (alert.status !== 'active') {
    return mockError('SOS alert is not active', 'ALERT_NOT_ACTIVE');
  }
  
  // Update alert status
  alert.status = 'cancelled';
  alert.cancelledAt = new Date().toISOString();
  alert.updatedAt = new Date().toISOString();
  sosAlerts.set(alertId, alert);
  
  console.log('[Demo SOS] Alert cancelled:', alertId);
  
  return mockSuccess({
    alertId,
    status: 'cancelled',
    message: 'SOS alert cancelled successfully',
  });
};

/**
 * Handle SOS resolution with feedback
 * @param {string} url - Request URL
 * @param {Object} data - Resolution data
 * @param {Array|string} match - URL match result
 * @returns {Object} Mock response
 */
export const handleResolveSOS = async (url, data, match) => {
  // Extract alert ID from URL
  let alertId;
  if (Array.isArray(match) && match[1]) {
    alertId = match[1];
  } else {
    const urlParts = url.split('/');
    alertId = urlParts[urlParts.length - 2];
  }
  
  if (!alertId) {
    return mockError('Alert ID is required', 'ALERT_ID_REQUIRED');
  }
  
  const alert = sosAlerts.get(alertId);
  if (!alert) {
    return mockError('SOS alert not found', 'ALERT_NOT_FOUND');
  }
  
  // Update alert status
  alert.status = 'resolved';
  alert.resolvedAt = new Date().toISOString();
  alert.updatedAt = new Date().toISOString();
  alert.feedback = data.feedback || '';
  alert.resolvedByUser = data.resolvedByUser || false;
  sosAlerts.set(alertId, alert);
  
  console.log('[Demo SOS] Alert resolved:', alertId);
  
  return mockSuccess({
    alertId,
    status: 'resolved',
    message: 'SOS alert resolved successfully',
  });
};

/**
 * Handle get SOS alert
 * @param {string} url - Request URL
 * @param {Object} params - Query params
 * @param {Array|string} match - URL match result
 * @returns {Object} Mock response with alert
 */
export const handleGetSOS = async (url, params, match) => {
  // Extract alert ID from URL
  let alertId;
  if (Array.isArray(match) && match[1]) {
    alertId = match[1];
  } else {
    const urlParts = url.split('/');
    alertId = urlParts[urlParts.length - 1];
  }
  
  if (!alertId) {
    return mockError('Alert ID is required', 'ALERT_ID_REQUIRED');
  }
  
  const alert = sosAlerts.get(alertId);
  if (!alert) {
    return mockError('SOS alert not found', 'ALERT_NOT_FOUND');
  }
  
  return mockSuccess({
    ...alert,
  });
};

/**
 * Register all SOS handlers with the interceptor
 */
export const registerSOSHandlers = () => {
  // Register with /api/ prefix
  registerPostHandler('/api/sos/trigger', handleTriggerSOS);
  registerPostHandler(/^\/api\/sos\/([^/]+)\/cancel$/, handleCancelSOS);
  registerPostHandler(/^\/api\/sos\/([^/]+)\/resolve$/, handleResolveSOS);
  registerGetHandler(/^\/api\/sos\/([^/]+)$/, handleGetSOS);
  
  // Also register without /api/ prefix
  registerPostHandler('/sos/trigger', handleTriggerSOS);
  registerPostHandler(/^\/sos\/([^/]+)\/cancel$/, handleCancelSOS);
  registerPostHandler(/^\/sos\/([^/]+)\/resolve$/, handleResolveSOS);
  registerGetHandler(/^\/sos\/([^/]+)$/, handleGetSOS);
};

/**
 * Clear all SOS alerts (for testing)
 */
export const clearSOSAlerts = () => {
  sosAlerts.clear();
  sosIdCounter = 1;
};

/**
 * Get all SOS alerts (for testing)
 * @returns {Array} All SOS alerts
 */
export const getAllSOSAlerts = () => {
  return Array.from(sosAlerts.values());
};

export default {
  handleTriggerSOS,
  handleCancelSOS,
  handleResolveSOS,
  handleGetSOS,
  registerSOSHandlers,
  clearSOSAlerts,
  getAllSOSAlerts,
};
