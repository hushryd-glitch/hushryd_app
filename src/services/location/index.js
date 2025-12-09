/**
 * Location Service Exports
 */

export {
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
} from './locationService';

export { default } from './locationService';
