/**
 * Offline Storage Service for HushRyd Mobile App
 * 
 * Provides offline data caching and sync functionality.
 * Uses AsyncStorage for persistent key-value storage.
 * Requirements: 3.6, 10.1, 10.2, 10.4, 10.5
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

// Storage keys
const STORAGE_KEYS = {
  CACHED_BOOKINGS: 'hushryd_cached_bookings',
  CACHED_TRIPS: 'hushryd_cached_trips',
  ACTION_QUEUE: 'hushryd_action_queue',
  LAST_SYNC_TIME: 'hushryd_last_sync_time',
  SYNC_CONFLICTS: 'hushryd_sync_conflicts',
};

/**
 * Generate unique ID for queued actions
 * @returns {string}
 */
const generateActionId = () => {
  return `action_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

// ============ BOOKING CACHE FUNCTIONS ============

/**
 * Cache bookings locally for offline access
 * @param {Array} bookings - Array of booking objects
 * @returns {Promise<boolean>} Success status
 * Requirements: 3.6, 10.1
 */
export const cacheBookings = async (bookings) => {
  try {
    if (!Array.isArray(bookings)) {
      return false;
    }
    const bookingsMap = {};
    bookings.forEach(booking => {
      if (booking && booking.id) {
        bookingsMap[booking.id] = booking;
      }
    });
    await AsyncStorage.setItem(
      STORAGE_KEYS.CACHED_BOOKINGS,
      JSON.stringify(bookingsMap)
    );
    return true;
  } catch (error) {
    console.error('Error caching bookings:', error);
    return false;
  }
};


/**
 * Get cached bookings from local storage
 * @returns {Promise<Array>} Array of cached bookings
 * Requirements: 3.6, 10.1
 */
export const getCachedBookings = async () => {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.CACHED_BOOKINGS);
    if (!data) return [];
    const bookingsMap = JSON.parse(data);
    return Object.values(bookingsMap);
  } catch (error) {
    console.error('Error getting cached bookings:', error);
    return [];
  }
};

/**
 * Get a specific cached booking by ID
 * @param {string} bookingId - Booking ID to retrieve
 * @returns {Promise<Object|null>} Cached booking or null
 * Requirements: 3.6
 */
export const getCachedBookingById = async (bookingId) => {
  try {
    if (!bookingId) return null;
    const data = await AsyncStorage.getItem(STORAGE_KEYS.CACHED_BOOKINGS);
    if (!data) return null;
    const bookingsMap = JSON.parse(data);
    return bookingsMap[bookingId] || null;
  } catch (error) {
    console.error('Error getting cached booking:', error);
    return null;
  }
};

/**
 * Update a single cached booking
 * @param {Object} booking - Booking object to update
 * @returns {Promise<boolean>} Success status
 */
export const updateCachedBooking = async (booking) => {
  try {
    if (!booking || !booking.id) return false;
    const data = await AsyncStorage.getItem(STORAGE_KEYS.CACHED_BOOKINGS);
    const bookingsMap = data ? JSON.parse(data) : {};
    bookingsMap[booking.id] = booking;
    await AsyncStorage.setItem(
      STORAGE_KEYS.CACHED_BOOKINGS,
      JSON.stringify(bookingsMap)
    );
    return true;
  } catch (error) {
    console.error('Error updating cached booking:', error);
    return false;
  }
};

// ============ TRIP CACHE FUNCTIONS ============

/**
 * Cache a trip locally for offline access
 * @param {Object} trip - Trip object to cache
 * @returns {Promise<boolean>} Success status
 * Requirements: 10.1
 */
export const cacheTrip = async (trip) => {
  try {
    if (!trip || !trip.id) return false;
    const data = await AsyncStorage.getItem(STORAGE_KEYS.CACHED_TRIPS);
    const tripsMap = data ? JSON.parse(data) : {};
    tripsMap[trip.id] = trip;
    await AsyncStorage.setItem(
      STORAGE_KEYS.CACHED_TRIPS,
      JSON.stringify(tripsMap)
    );
    return true;
  } catch (error) {
    console.error('Error caching trip:', error);
    return false;
  }
};

/**
 * Get a cached trip by ID
 * @param {string} tripId - Trip ID to retrieve
 * @returns {Promise<Object|null>} Cached trip or null
 * Requirements: 10.1
 */
export const getCachedTrip = async (tripId) => {
  try {
    if (!tripId) return null;
    const data = await AsyncStorage.getItem(STORAGE_KEYS.CACHED_TRIPS);
    if (!data) return null;
    const tripsMap = JSON.parse(data);
    return tripsMap[tripId] || null;
  } catch (error) {
    console.error('Error getting cached trip:', error);
    return null;
  }
};

/**
 * Get all cached trips
 * @returns {Promise<Array>} Array of cached trips
 */
export const getCachedTrips = async () => {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.CACHED_TRIPS);
    if (!data) return [];
    const tripsMap = JSON.parse(data);
    return Object.values(tripsMap);
  } catch (error) {
    console.error('Error getting cached trips:', error);
    return [];
  }
};


// ============ ACTION QUEUE FUNCTIONS ============

/**
 * Queue an action for later sync when offline
 * @param {Object} actionData - Action to queue
 * @param {'booking'|'profile'|'rating'} actionData.type - Action type
 * @param {'create'|'update'|'delete'} actionData.action - Operation type
 * @param {*} actionData.data - Action payload
 * @returns {Promise<string|null>} Action ID or null on failure
 * Requirements: 10.2
 */
export const queueAction = async (actionData) => {
  try {
    if (!actionData || !actionData.type || !actionData.action) {
      return null;
    }
    const queuedAction = {
      id: generateActionId(),
      type: actionData.type,
      action: actionData.action,
      data: actionData.data,
      timestamp: new Date().toISOString(),
      retryCount: 0,
    };
    const data = await AsyncStorage.getItem(STORAGE_KEYS.ACTION_QUEUE);
    const queue = data ? JSON.parse(data) : [];
    queue.push(queuedAction);
    await AsyncStorage.setItem(
      STORAGE_KEYS.ACTION_QUEUE,
      JSON.stringify(queue)
    );
    return queuedAction.id;
  } catch (error) {
    console.error('Error queueing action:', error);
    return null;
  }
};

/**
 * Get all queued actions
 * @returns {Promise<Array>} Array of queued actions sorted by timestamp
 * Requirements: 10.2
 */
export const getQueuedActions = async () => {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.ACTION_QUEUE);
    if (!data) return [];
    const queue = JSON.parse(data);
    // Sort by timestamp (chronological order)
    return queue.sort((a, b) => 
      new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );
  } catch (error) {
    console.error('Error getting queued actions:', error);
    return [];
  }
};

/**
 * Remove a specific action from the queue
 * @param {string} actionId - Action ID to remove
 * @returns {Promise<boolean>} Success status
 */
export const removeQueuedAction = async (actionId) => {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.ACTION_QUEUE);
    if (!data) return true;
    const queue = JSON.parse(data);
    const filteredQueue = queue.filter(action => action.id !== actionId);
    await AsyncStorage.setItem(
      STORAGE_KEYS.ACTION_QUEUE,
      JSON.stringify(filteredQueue)
    );
    return true;
  } catch (error) {
    console.error('Error removing queued action:', error);
    return false;
  }
};

/**
 * Update retry count for a queued action
 * @param {string} actionId - Action ID to update
 * @returns {Promise<boolean>} Success status
 */
export const incrementActionRetry = async (actionId) => {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.ACTION_QUEUE);
    if (!data) return false;
    const queue = JSON.parse(data);
    const actionIndex = queue.findIndex(a => a.id === actionId);
    if (actionIndex === -1) return false;
    queue[actionIndex].retryCount += 1;
    await AsyncStorage.setItem(
      STORAGE_KEYS.ACTION_QUEUE,
      JSON.stringify(queue)
    );
    return true;
  } catch (error) {
    console.error('Error incrementing action retry:', error);
    return false;
  }
};


// ============ SYNC FUNCTIONS ============

/**
 * Execute a single queued action against the API
 * @param {Object} action - Queued action to execute
 * @param {Function} apiClient - API client with post, put, del methods
 * @returns {Promise<{success: boolean, conflict?: Object}>}
 */
const executeAction = async (action, apiClient) => {
  try {
    const { type, action: operation, data } = action;
    let response;
    
    switch (type) {
      case 'booking':
        if (operation === 'create') {
          response = await apiClient.post('/api/bookings', data);
        } else if (operation === 'update') {
          response = await apiClient.put(`/api/bookings/${data.id}`, data);
        } else if (operation === 'delete') {
          response = await apiClient.del(`/api/bookings/${data.id}`);
        }
        break;
      case 'profile':
        if (operation === 'update') {
          response = await apiClient.put('/api/profile', data);
        }
        break;
      case 'rating':
        if (operation === 'create') {
          response = await apiClient.post(`/api/bookings/${data.bookingId}/rating`, data);
        }
        break;
      default:
        return { success: false };
    }
    
    if (response && response.success) {
      return { success: true, serverData: response.data };
    }
    
    // Check for conflict (server has newer data)
    if (response && response.code === 'CONFLICT') {
      return {
        success: false,
        conflict: {
          actionId: action.id,
          type: 'data_conflict',
          message: response.error || 'Server has newer data',
          serverData: response.data,
          localData: data,
        },
      };
    }
    
    return { success: false };
  } catch (error) {
    console.error('Error executing action:', error);
    return { success: false };
  }
};

/**
 * Sync all queued actions with the server
 * Uses server-wins strategy for conflict resolution
 * @param {Object} apiClient - API client with post, put, del methods
 * @returns {Promise<SyncResult>}
 * Requirements: 10.4, 10.5
 */
export const syncQueuedActions = async (apiClient) => {
  const result = {
    success: true,
    synced: 0,
    failed: 0,
    conflicts: [],
  };
  
  try {
    const queue = await getQueuedActions();
    if (queue.length === 0) {
      return result;
    }
    
    const MAX_RETRIES = 3;
    
    for (const action of queue) {
      // Skip actions that have exceeded retry limit
      if (action.retryCount >= MAX_RETRIES) {
        result.failed += 1;
        result.conflicts.push({
          actionId: action.id,
          type: 'max_retries',
          message: 'Action exceeded maximum retry attempts',
          localData: action.data,
        });
        continue;
      }
      
      const execResult = await executeAction(action, apiClient);
      
      if (execResult.success) {
        await removeQueuedAction(action.id);
        result.synced += 1;
        
        // Update local cache with server data (server-wins)
        if (execResult.serverData) {
          if (action.type === 'booking' && execResult.serverData.booking) {
            await updateCachedBooking(execResult.serverData.booking);
          }
        }
      } else if (execResult.conflict) {
        // Server-wins: update local data with server version
        result.conflicts.push(execResult.conflict);
        await removeQueuedAction(action.id);
        
        // Update local cache with server data
        if (execResult.conflict.serverData) {
          if (action.type === 'booking') {
            await updateCachedBooking(execResult.conflict.serverData);
          }
        }
        result.failed += 1;
      } else {
        await incrementActionRetry(action.id);
        result.failed += 1;
      }
    }
    
    // Store conflicts for user notification
    if (result.conflicts.length > 0) {
      await AsyncStorage.setItem(
        STORAGE_KEYS.SYNC_CONFLICTS,
        JSON.stringify(result.conflicts)
      );
    }
    
    // Update last sync time
    await AsyncStorage.setItem(
      STORAGE_KEYS.LAST_SYNC_TIME,
      new Date().toISOString()
    );
    
    result.success = result.failed === 0;
    return result;
  } catch (error) {
    console.error('Error syncing queued actions:', error);
    result.success = false;
    return result;
  }
};


// ============ UTILITY FUNCTIONS ============

/**
 * Get the last sync timestamp
 * @returns {Promise<string|null>} ISO timestamp or null
 * Requirements: 10.3
 */
export const getLastSyncTime = async () => {
  try {
    return await AsyncStorage.getItem(STORAGE_KEYS.LAST_SYNC_TIME);
  } catch (error) {
    console.error('Error getting last sync time:', error);
    return null;
  }
};

/**
 * Get any unresolved sync conflicts
 * @returns {Promise<Array>} Array of conflict objects
 */
export const getSyncConflicts = async () => {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.SYNC_CONFLICTS);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('Error getting sync conflicts:', error);
    return [];
  }
};

/**
 * Clear sync conflicts after user acknowledgment
 * @returns {Promise<boolean>} Success status
 */
export const clearSyncConflicts = async () => {
  try {
    await AsyncStorage.removeItem(STORAGE_KEYS.SYNC_CONFLICTS);
    return true;
  } catch (error) {
    console.error('Error clearing sync conflicts:', error);
    return false;
  }
};

/**
 * Clear all cached data
 * @returns {Promise<boolean>} Success status
 */
export const clearCache = async () => {
  try {
    await AsyncStorage.multiRemove([
      STORAGE_KEYS.CACHED_BOOKINGS,
      STORAGE_KEYS.CACHED_TRIPS,
      STORAGE_KEYS.ACTION_QUEUE,
      STORAGE_KEYS.SYNC_CONFLICTS,
    ]);
    return true;
  } catch (error) {
    console.error('Error clearing cache:', error);
    return false;
  }
};

/**
 * Get queue size (number of pending actions)
 * @returns {Promise<number>} Number of queued actions
 */
export const getQueueSize = async () => {
  try {
    const queue = await getQueuedActions();
    return queue.length;
  } catch (error) {
    return 0;
  }
};

/**
 * Check if there are pending actions to sync
 * @returns {Promise<boolean>} True if there are pending actions
 */
export const hasPendingActions = async () => {
  const size = await getQueueSize();
  return size > 0;
};

export default {
  // Booking cache
  cacheBookings,
  getCachedBookings,
  getCachedBookingById,
  updateCachedBooking,
  // Trip cache
  cacheTrip,
  getCachedTrip,
  getCachedTrips,
  // Action queue
  queueAction,
  getQueuedActions,
  removeQueuedAction,
  // Sync
  syncQueuedActions,
  getLastSyncTime,
  getSyncConflicts,
  clearSyncConflicts,
  // Utilities
  clearCache,
  getQueueSize,
  hasPendingActions,
  STORAGE_KEYS,
};
