/**
 * SOS Service for HushRyd Mobile App
 * 
 * Provides emergency SOS functionality including triggering alerts,
 * cancelling alerts, and resolving with feedback.
 * Requirements: 8.1, 8.2
 */

import * as Location from 'expo-location';
import apiClient from '../api';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Storage keys
const STORAGE_KEYS = {
  ACTIVE_SOS: 'hushryd_active_sos',
};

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
 */

/**
 * @typedef {Object} SOSResponse
 * @property {boolean} success
 * @property {string} alertId
 * @property {EmergencyContact[]} emergencyContacts
 * @property {string} timestamp
 */

/**
 * @typedef {Object} SOSAlert
 * @property {string} id
 * @property {string} [tripId]
 * @property {Coordinates} location
 * @property {'active'|'resolved'|'cancelled'} status
 * @property {string} createdAt
 */

/**
 * @typedef {Object} EmergencyContact
 * @property {string} name
 * @property {string} phone
 * @property {string} relationship
 */

/**
 * Get current GPS location with high accuracy
 * @returns {Promise<{coordinates: Coordinates, accuracy: number}|null>}
 * Requirements: 8.1
 */
export const getHighAccuracyLocation = async () => {
  try {
    // Check permissions
    const { status } = await Location.getForegroundPermissionsAsync();
    if (status !== 'granted') {
      const { status: newStatus } = await Location.requestForegroundPermissionsAsync();
      if (newStatus !== 'granted') {
        return null;
      }
    }

    // Get location with high accuracy
    const location = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.BestForNavigation,
      maximumAge: 5000, // Accept location up to 5 seconds old
    });

    return {
      coordinates: {
        lat: location.coords.latitude,
        lng: location.coords.longitude,
      },
      accuracy: location.coords.accuracy,
    };
  } catch (error) {
    console.error('Error getting high accuracy location:', error);
    return null;
  }
};

/**
 * Build SOS payload with required fields
 * @param {string} [tripId] - Trip ID if in active trip
 * @param {string} [bookingId] - Booking ID if passenger
 * @returns {Promise<SOSPayload|null>}
 * Requirements: 8.1, 8.2
 */
export const buildSOSPayload = async (tripId = null, bookingId = null) => {
  const locationData = await getHighAccuracyLocation();
  
  if (!locationData) {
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
 * Validate SOS payload completeness
 * @param {SOSPayload} payload - SOS payload to validate
 * @returns {boolean} Whether payload is complete
 */
export const validateSOSPayload = (payload) => {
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
  
  return true;
};

/**
 * Trigger an SOS alert
 * Captures GPS location with high accuracy and sends to backend
 * @param {string} [tripId] - Trip ID if in active trip
 * @param {string} [bookingId] - Booking ID if passenger
 * @returns {Promise<SOSResponse>}
 * Requirements: 8.1, 8.2
 */
export const triggerSOS = async (tripId = null, bookingId = null) => {
  try {
    // Build payload with location
    const payload = await buildSOSPayload(tripId, bookingId);
    
    if (!payload) {
      return {
        success: false,
        error: 'Unable to get current location. Please enable location services.',
        code: 'LOCATION_UNAVAILABLE',
      };
    }

    // Validate payload
    if (!validateSOSPayload(payload)) {
      return {
        success: false,
        error: 'Invalid location data. Please try again.',
        code: 'INVALID_PAYLOAD',
      };
    }

    // Send SOS to backend
    const response = await apiClient.post('/api/sos/trigger', {
      tripId: payload.tripId,
      bookingId: payload.bookingId,
      location: {
        coordinates: payload.coordinates,
        timestamp: payload.timestamp,
        accuracy: payload.accuracy,
      },
    });

    if (response.success && response.data) {
      // Store active SOS alert locally
      const activeAlert = {
        alertId: response.data.alertId,
        tripId: payload.tripId,
        bookingId: payload.bookingId,
        location: payload.coordinates,
        timestamp: payload.timestamp,
        status: 'active',
      };
      
      await AsyncStorage.setItem(
        STORAGE_KEYS.ACTIVE_SOS,
        JSON.stringify(activeAlert)
      );

      return {
        success: true,
        alertId: response.data.alertId,
        emergencyContacts: response.data.emergencyContacts || [],
        timestamp: payload.timestamp,
        location: payload.coordinates,
      };
    }

    return {
      success: false,
      error: response.error || 'Failed to trigger SOS alert',
      code: response.code || 'SOS_TRIGGER_FAILED',
    };
  } catch (error) {
    console.error('Error triggering SOS:', error);
    return {
      success: false,
      error: error.message || 'An unexpected error occurred',
      code: 'SOS_ERROR',
    };
  }
};

/**
 * Cancel an active SOS alert
 * @param {string} alertId - SOS alert ID to cancel
 * @returns {Promise<{success: boolean, error?: string}>}
 */
export const cancelSOS = async (alertId) => {
  try {
    if (!alertId) {
      return {
        success: false,
        error: 'Alert ID is required',
        code: 'ALERT_ID_REQUIRED',
      };
    }

    const response = await apiClient.post(`/api/sos/${alertId}/cancel`);

    if (response.success) {
      // Clear local active SOS
      await AsyncStorage.removeItem(STORAGE_KEYS.ACTIVE_SOS);
      
      return {
        success: true,
        message: 'SOS alert cancelled successfully',
      };
    }

    return {
      success: false,
      error: response.error || 'Failed to cancel SOS alert',
      code: response.code || 'CANCEL_FAILED',
    };
  } catch (error) {
    console.error('Error cancelling SOS:', error);
    return {
      success: false,
      error: error.message || 'An unexpected error occurred',
      code: 'CANCEL_ERROR',
    };
  }
};

/**
 * Resolve an SOS alert with feedback
 * @param {string} alertId - SOS alert ID to resolve
 * @param {string} feedback - User feedback about the resolution
 * @returns {Promise<{success: boolean, error?: string}>}
 * Requirements: 8.5
 */
export const resolveSOSWithFeedback = async (alertId, feedback) => {
  try {
    if (!alertId) {
      return {
        success: false,
        error: 'Alert ID is required',
        code: 'ALERT_ID_REQUIRED',
      };
    }

    const response = await apiClient.post(`/api/sos/${alertId}/resolve`, {
      feedback: feedback || '',
      resolvedByUser: true,
    });

    if (response.success) {
      // Clear local active SOS
      await AsyncStorage.removeItem(STORAGE_KEYS.ACTIVE_SOS);
      
      return {
        success: true,
        message: 'SOS alert resolved successfully',
      };
    }

    return {
      success: false,
      error: response.error || 'Failed to resolve SOS alert',
      code: response.code || 'RESOLVE_FAILED',
    };
  } catch (error) {
    console.error('Error resolving SOS:', error);
    return {
      success: false,
      error: error.message || 'An unexpected error occurred',
      code: 'RESOLVE_ERROR',
    };
  }
};

/**
 * Get active SOS alert (if any)
 * @returns {Promise<SOSAlert|null>}
 */
export const getActiveSOSAlert = async () => {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.ACTIVE_SOS);
    if (!data) return null;
    
    const alert = JSON.parse(data);
    
    // Verify alert is still active on server
    const response = await apiClient.get(`/api/sos/${alert.alertId}`);
    
    if (response.success && response.data) {
      // Update local status if changed
      if (response.data.status !== 'active') {
        await AsyncStorage.removeItem(STORAGE_KEYS.ACTIVE_SOS);
        return null;
      }
      
      return {
        id: alert.alertId,
        tripId: alert.tripId,
        bookingId: alert.bookingId,
        location: alert.location,
        status: response.data.status,
        createdAt: alert.timestamp,
        emergencyContacts: response.data.emergencyContacts || [],
      };
    }
    
    // If server doesn't have the alert, clear local
    await AsyncStorage.removeItem(STORAGE_KEYS.ACTIVE_SOS);
    return null;
  } catch (error) {
    console.error('Error getting active SOS alert:', error);
    return null;
  }
};

/**
 * Get user's emergency contacts
 * @returns {Promise<EmergencyContact[]>}
 */
export const getEmergencyContacts = async () => {
  try {
    const response = await apiClient.get('/api/profile/emergency-contacts');
    
    if (response.success && response.data) {
      return response.data.emergencyContacts || [];
    }
    
    return [];
  } catch (error) {
    console.error('Error getting emergency contacts:', error);
    return [];
  }
};

/**
 * Clear local SOS state (for cleanup)
 * @returns {Promise<void>}
 */
export const clearLocalSOSState = async () => {
  try {
    await AsyncStorage.removeItem(STORAGE_KEYS.ACTIVE_SOS);
  } catch (error) {
    console.error('Error clearing local SOS state:', error);
  }
};

export default {
  triggerSOS,
  cancelSOS,
  resolveSOSWithFeedback,
  getActiveSOSAlert,
  getEmergencyContacts,
  getHighAccuracyLocation,
  buildSOSPayload,
  validateSOSPayload,
  clearLocalSOSState,
  STORAGE_KEYS,
};
