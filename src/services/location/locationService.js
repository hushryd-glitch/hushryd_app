/**
 * Location Service for HushRyd Mobile App
 * 
 * Provides location tracking functionality for real-time trip tracking.
 * Supports background location updates and offline queueing.
 * Requirements: 6.1, 6.3, 6.4, 2.6, 7.2 (demo mode)
 */

import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as apiClient from '../api/client';
import * as mockApiInterceptor from '../demo/mockApiInterceptor';
import { isDemoMode } from '../demo/demoConfig';

// Storage keys
const STORAGE_KEYS = {
  LOCATION_QUEUE: 'hushryd_location_queue',
  TRACKING_STATE: 'hushryd_tracking_state',
};

// Tracking state
let isTracking = false;
let currentTripId = null;
let locationSubscription = null;
let lastUpdateTime = null;

/**
 * @typedef {Object} Coordinates
 * @property {number} lat
 * @property {number} lng
 */

/**
 * @typedef {Object} LocationUpdate
 * @property {string} tripId
 * @property {Coordinates} coordinates
 * @property {string} timestamp
 * @property {number} accuracy
 * @property {number} [speed]
 * @property {number} [heading]
 */

/**
 * @typedef {Object} TrackingStatus
 * @property {boolean} isTracking
 * @property {string} [tripId]
 * @property {string} [lastUpdate]
 * @property {number} queuedUpdates
 */

/**
 * Request location permissions
 * @returns {Promise<boolean>} Whether permissions were granted
 */
export const requestLocationPermissions = async () => {
  try {
    const { status: foregroundStatus } = await Location.requestForegroundPermissionsAsync();
    if (foregroundStatus !== 'granted') {
      return false;
    }
    
    // Request background permissions for tracking during trips
    // Background permission is optional but preferred for continuous tracking
    await Location.requestBackgroundPermissionsAsync();
    return foregroundStatus === 'granted';
  } catch (error) {
    console.error('Error requesting location permissions:', error);
    return false;
  }
};

/**
 * Check if location permissions are granted
 * @returns {Promise<{foreground: boolean, background: boolean}>}
 */
export const checkLocationPermissions = async () => {
  try {
    const foreground = await Location.getForegroundPermissionsAsync();
    const background = await Location.getBackgroundPermissionsAsync();
    return {
      foreground: foreground.status === 'granted',
      background: background.status === 'granted',
    };
  } catch (error) {
    console.error('Error checking location permissions:', error);
    return { foreground: false, background: false };
  }
};

/**
 * Get current device location
 * @returns {Promise<Coordinates|null>}
 * Requirements: 6.1
 */
export const getCurrentLocation = async () => {
  try {
    const permissions = await checkLocationPermissions();
    if (!permissions.foreground) {
      const granted = await requestLocationPermissions();
      if (!granted) {
        return null;
      }
    }
    
    const location = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.High,
    });
    
    return {
      lat: location.coords.latitude,
      lng: location.coords.longitude,
    };
  } catch (error) {
    console.error('Error getting current location:', error);
    return null;
  }
};


/**
 * Get detailed location with accuracy, speed, and heading
 * @returns {Promise<LocationUpdate|null>}
 */
export const getDetailedLocation = async (tripId) => {
  try {
    const location = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.High,
    });
    
    return {
      tripId,
      coordinates: {
        lat: location.coords.latitude,
        lng: location.coords.longitude,
      },
      timestamp: new Date().toISOString(),
      accuracy: location.coords.accuracy,
      speed: location.coords.speed,
      heading: location.coords.heading,
    };
  } catch (error) {
    console.error('Error getting detailed location:', error);
    return null;
  }
};

// ============ LOCATION QUEUE FUNCTIONS ============

/**
 * Queue a location update for later sync (when offline)
 * @param {LocationUpdate} locationUpdate - Location update to queue
 * @returns {Promise<boolean>} Success status
 * Requirements: 6.4
 */
export const queueLocationUpdate = async (locationUpdate) => {
  try {
    if (!locationUpdate || !locationUpdate.tripId || !locationUpdate.coordinates) {
      return false;
    }
    
    const data = await AsyncStorage.getItem(STORAGE_KEYS.LOCATION_QUEUE);
    const queue = data ? JSON.parse(data) : [];
    
    queue.push({
      ...locationUpdate,
      queuedAt: new Date().toISOString(),
    });
    
    await AsyncStorage.setItem(
      STORAGE_KEYS.LOCATION_QUEUE,
      JSON.stringify(queue)
    );
    
    return true;
  } catch (error) {
    console.error('Error queueing location update:', error);
    return false;
  }
};

/**
 * Get all queued location updates
 * @returns {Promise<LocationUpdate[]>} Array of queued updates sorted by timestamp
 * Requirements: 6.4
 */
export const getQueuedLocationUpdates = async () => {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.LOCATION_QUEUE);
    if (!data) return [];
    
    const queue = JSON.parse(data);
    // Sort by timestamp (chronological order)
    return queue.sort((a, b) => 
      new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );
  } catch (error) {
    console.error('Error getting queued location updates:', error);
    return [];
  }
};

/**
 * Clear all queued location updates
 * @returns {Promise<boolean>} Success status
 */
export const clearLocationQueue = async () => {
  try {
    await AsyncStorage.removeItem(STORAGE_KEYS.LOCATION_QUEUE);
    return true;
  } catch (error) {
    console.error('Error clearing location queue:', error);
    return false;
  }
};

/**
 * Get the number of queued location updates
 * @returns {Promise<number>}
 */
export const getQueuedUpdatesCount = async () => {
  try {
    const queue = await getQueuedLocationUpdates();
    return queue.length;
  } catch (error) {
    return 0;
  }
};

/**
 * Sync all queued location updates with the server
 * Sends updates in chronological order
 * Uses mock interceptor in demo mode.
 * @returns {Promise<{success: boolean, synced: number, failed: number}>}
 * Requirements: 6.4
 */
export const syncQueuedUpdates = async () => {
  const result = {
    success: true,
    synced: 0,
    failed: 0,
  };
  
  try {
    const queue = await getQueuedLocationUpdates();
    if (queue.length === 0) {
      return result;
    }
    
    // Use mock interceptor in demo mode
    const demoEnabled = await isDemoMode();
    const client = demoEnabled ? mockApiInterceptor : apiClient;
    
    const successfulIds = [];
    
    for (const update of queue) {
      try {
        const response = await client.post('/api/tracking/location', {
          tripId: update.tripId,
          latitude: update.coordinates.lat,
          longitude: update.coordinates.lng,
          timestamp: update.timestamp,
          accuracy: update.accuracy,
          speed: update.speed,
          heading: update.heading,
        });
        
        if (response.success) {
          successfulIds.push(update.timestamp);
          result.synced += 1;
        } else {
          result.failed += 1;
        }
      } catch (error) {
        console.error('Error syncing location update:', error);
        result.failed += 1;
      }
    }
    
    // Remove successfully synced updates from queue
    if (successfulIds.length > 0) {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.LOCATION_QUEUE);
      if (data) {
        const remainingQueue = JSON.parse(data).filter(
          update => !successfulIds.includes(update.timestamp)
        );
        await AsyncStorage.setItem(
          STORAGE_KEYS.LOCATION_QUEUE,
          JSON.stringify(remainingQueue)
        );
      }
    }
    
    result.success = result.failed === 0;
    return result;
  } catch (error) {
    console.error('Error syncing queued updates:', error);
    result.success = false;
    return result;
  }
};


// ============ TRACKING FUNCTIONS ============

/**
 * Send location update to server
 * Uses mock interceptor in demo mode.
 * @param {LocationUpdate} locationUpdate - Location update to send
 * @param {boolean} isOnline - Whether device is online
 * @returns {Promise<boolean>} Success status
 */
const sendLocationUpdate = async (locationUpdate, isOnline = true) => {
  if (!isOnline) {
    // Queue for later sync
    return await queueLocationUpdate(locationUpdate);
  }
  
  try {
    // Use mock interceptor in demo mode
    const demoEnabled = await isDemoMode();
    const client = demoEnabled ? mockApiInterceptor : apiClient;
    
    const response = await client.post('/api/tracking/location', {
      tripId: locationUpdate.tripId,
      latitude: locationUpdate.coordinates.lat,
      longitude: locationUpdate.coordinates.lng,
      timestamp: locationUpdate.timestamp,
      accuracy: locationUpdate.accuracy,
      speed: locationUpdate.speed,
      heading: locationUpdate.heading,
    });
    
    if (response.success) {
      lastUpdateTime = new Date().toISOString();
      return true;
    }
    
    // If server request fails, queue for later
    await queueLocationUpdate(locationUpdate);
    return false;
  } catch (error) {
    console.error('Error sending location update:', error);
    // Queue for later sync on error
    await queueLocationUpdate(locationUpdate);
    return false;
  }
};

/**
 * Handle location update from subscription
 * @param {Object} location - Location object from expo-location
 */
const handleLocationUpdate = async (location) => {
  if (!isTracking || !currentTripId) return;
  
  const locationUpdate = {
    tripId: currentTripId,
    coordinates: {
      lat: location.coords.latitude,
      lng: location.coords.longitude,
    },
    timestamp: new Date().toISOString(),
    accuracy: location.coords.accuracy,
    speed: location.coords.speed,
    heading: location.coords.heading,
  };
  
  await sendLocationUpdate(locationUpdate);
};

/**
 * Start tracking location for a trip
 * @param {string} tripId - Trip ID to track
 * @returns {Promise<boolean>} Success status
 * Requirements: 6.1, 6.3
 */
export const startTracking = async (tripId) => {
  try {
    if (isTracking) {
      // Already tracking, update trip ID if different
      if (currentTripId !== tripId) {
        currentTripId = tripId;
      }
      return true;
    }
    
    const permissions = await checkLocationPermissions();
    if (!permissions.foreground) {
      const granted = await requestLocationPermissions();
      if (!granted) {
        return false;
      }
    }
    
    currentTripId = tripId;
    isTracking = true;
    
    // Save tracking state
    await AsyncStorage.setItem(
      STORAGE_KEYS.TRACKING_STATE,
      JSON.stringify({ tripId, startedAt: new Date().toISOString() })
    );
    
    // Start location subscription
    locationSubscription = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.High,
        timeInterval: 10000, // Update every 10 seconds
        distanceInterval: 50, // Or every 50 meters
      },
      handleLocationUpdate
    );
    
    // Send initial location
    const initialLocation = await getDetailedLocation(tripId);
    if (initialLocation) {
      await sendLocationUpdate(initialLocation);
    }
    
    return true;
  } catch (error) {
    console.error('Error starting tracking:', error);
    isTracking = false;
    currentTripId = null;
    return false;
  }
};

/**
 * Stop tracking location
 * @returns {Promise<void>}
 * Requirements: 6.5
 */
export const stopTracking = async () => {
  try {
    if (locationSubscription) {
      locationSubscription.remove();
      locationSubscription = null;
    }
    
    isTracking = false;
    currentTripId = null;
    lastUpdateTime = null;
    
    // Clear tracking state
    await AsyncStorage.removeItem(STORAGE_KEYS.TRACKING_STATE);
    
    // Sync any remaining queued updates
    await syncQueuedUpdates();
  } catch (error) {
    console.error('Error stopping tracking:', error);
  }
};

/**
 * Get current tracking status
 * @returns {Promise<TrackingStatus>}
 */
export const getTrackingStatus = async () => {
  const queuedUpdates = await getQueuedUpdatesCount();
  
  return {
    isTracking,
    tripId: currentTripId,
    lastUpdate: lastUpdateTime,
    queuedUpdates,
  };
};

/**
 * Restore tracking state after app restart
 * @returns {Promise<boolean>} Whether tracking was restored
 */
export const restoreTrackingState = async () => {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.TRACKING_STATE);
    if (!data) return false;
    
    const state = JSON.parse(data);
    if (state.tripId) {
      return await startTracking(state.tripId);
    }
    
    return false;
  } catch (error) {
    console.error('Error restoring tracking state:', error);
    return false;
  }
};

// ============ TRACKING DATA FUNCTIONS ============

/**
 * Get tracking data for a booking (passenger view)
 * Uses mock interceptor in demo mode for simulated location updates.
 * @param {string} bookingId - Booking ID
 * @returns {Promise<Object|null>} Tracking data with location, ETA, distance
 * Requirements: 6.1, 6.2, 2.6, 7.2
 */
export const getTrackingData = async (bookingId) => {
  try {
    // Use mock interceptor in demo mode for simulated locations
    const demoEnabled = await isDemoMode();
    const client = demoEnabled ? mockApiInterceptor : apiClient;
    
    const response = await client.get(`/api/tracking/${bookingId}`);
    
    if (response.success && response.data) {
      return {
        location: response.data.location,
        eta: response.data.eta,
        etaMinutes: response.data.etaMinutes,
        distanceRemaining: response.data.distanceRemaining,
        lastUpdate: response.data.lastUpdate,
        tripStatus: response.data.tripStatus,
        progress: response.data.progress,
      };
    }
    
    return null;
  } catch (error) {
    console.error('Error getting tracking data:', error);
    return null;
  }
};

/**
 * Calculate ETA based on current location and destination
 * @param {Coordinates} currentLocation - Current vehicle location
 * @param {Coordinates} destination - Destination coordinates
 * @param {number} averageSpeed - Average speed in km/h (default: 40)
 * @returns {Object} ETA and distance information
 */
export const calculateETA = (currentLocation, destination, averageSpeed = 40) => {
  if (!currentLocation || !destination) {
    return { eta: null, distanceRemaining: null };
  }
  
  // Calculate distance using Haversine formula
  const R = 6371; // Earth's radius in km
  const dLat = toRad(destination.lat - currentLocation.lat);
  const dLng = toRad(destination.lng - currentLocation.lng);
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(currentLocation.lat)) * Math.cos(toRad(destination.lat)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  
  // Apply road factor (roads are not straight lines)
  const roadDistance = distance * 1.3;
  
  // Calculate time in minutes
  const timeInHours = roadDistance / averageSpeed;
  const timeInMinutes = Math.round(timeInHours * 60);
  
  // Calculate ETA
  const now = new Date();
  const eta = new Date(now.getTime() + timeInMinutes * 60000);
  
  return {
    eta: eta.toISOString(),
    etaMinutes: timeInMinutes,
    distanceRemaining: Math.round(roadDistance * 10) / 10, // Round to 1 decimal
  };
};

/**
 * Convert degrees to radians
 * @param {number} deg - Degrees
 * @returns {number} Radians
 */
const toRad = (deg) => deg * (Math.PI / 180);

export default {
  // Permissions
  requestLocationPermissions,
  checkLocationPermissions,
  // Current location
  getCurrentLocation,
  getDetailedLocation,
  // Queue functions
  queueLocationUpdate,
  getQueuedLocationUpdates,
  clearLocationQueue,
  getQueuedUpdatesCount,
  syncQueuedUpdates,
  // Tracking functions
  startTracking,
  stopTracking,
  getTrackingStatus,
  restoreTrackingState,
  // Tracking data
  getTrackingData,
  calculateETA,
  STORAGE_KEYS,
};
