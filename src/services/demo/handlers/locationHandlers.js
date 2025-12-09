/**
 * Mock Location Handlers for Demo Mode
 * 
 * Generates simulated location updates for ride tracking.
 * Interpolates between source and destination coordinates.
 * Requirements: 2.6, 7.2
 */

import demoStateManager from '../demoStateManager';
import { mockSuccess, mockError, registerGetHandler, registerPostHandler } from '../mockApiInterceptor';

// Active tracking sessions: bookingId -> tracking state
const activeTrackingSessions = new Map();

// Update interval in milliseconds (5 seconds as per requirements)
const LOCATION_UPDATE_INTERVAL = 5000;

// Average speed in km/h for simulation
const AVERAGE_SPEED_KMH = 45;

/**
 * Calculate distance between two coordinates using Haversine formula
 * @param {Object} coord1 - First coordinate {lat, lng}
 * @param {Object} coord2 - Second coordinate {lat, lng}
 * @returns {number} Distance in kilometers
 */
const calculateDistance = (coord1, coord2) => {
  const R = 6371; // Earth's radius in km
  const dLat = ((coord2.lat - coord1.lat) * Math.PI) / 180;
  const dLng = ((coord2.lng - coord1.lng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((coord1.lat * Math.PI) / 180) *
      Math.cos((coord2.lat * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

/**
 * Interpolate between two coordinates based on progress (0-1)
 * @param {Object} start - Start coordinate {lat, lng}
 * @param {Object} end - End coordinate {lat, lng}
 * @param {number} progress - Progress from 0 to 1
 * @returns {Object} Interpolated coordinate {lat, lng}
 */
export const interpolateCoordinates = (start, end, progress) => {
  // Clamp progress between 0 and 1
  const t = Math.max(0, Math.min(1, progress));
  
  return {
    lat: start.lat + (end.lat - start.lat) * t,
    lng: start.lng + (end.lng - start.lng) * t,
  };
};


/**
 * Calculate ETA based on remaining distance
 * @param {number} distanceKm - Distance in kilometers
 * @param {number} speedKmh - Speed in km/h
 * @returns {Object} ETA information
 */
const calculateETA = (distanceKm, speedKmh = AVERAGE_SPEED_KMH) => {
  const timeInHours = distanceKm / speedKmh;
  const timeInMinutes = Math.round(timeInHours * 60);
  
  const now = new Date();
  const eta = new Date(now.getTime() + timeInMinutes * 60000);
  
  return {
    eta: eta.toISOString(),
    etaMinutes: timeInMinutes,
    distanceRemaining: Math.round(distanceKm * 10) / 10,
  };
};

/**
 * Create or get a tracking session for a booking
 * @param {string} bookingId - Booking ID
 * @returns {Object|null} Tracking session or null if booking not found
 */
const getOrCreateTrackingSession = (bookingId) => {
  // Check if session already exists
  if (activeTrackingSessions.has(bookingId)) {
    return activeTrackingSessions.get(bookingId);
  }
  
  // Get booking from state
  const booking = demoStateManager.getBooking(bookingId);
  if (!booking) {
    return null;
  }
  
  // Get trip for source/destination
  const trip = demoStateManager.getTrip(booking.tripId);
  if (!trip) {
    return null;
  }
  
  // Get source and destination coordinates
  const source = trip.source?.coordinates || booking.pickupPoint?.coordinates;
  const destination = trip.destination?.coordinates || booking.dropPoint?.coordinates;
  
  if (!source || !destination) {
    return null;
  }
  
  // Calculate total distance
  const totalDistance = calculateDistance(source, destination);
  
  // Create new tracking session
  const session = {
    bookingId,
    tripId: booking.tripId,
    source,
    destination,
    totalDistance,
    startTime: Date.now(),
    progress: 0,
    currentLocation: { ...source },
    tripStatus: trip.status || 'in_progress',
    lastUpdate: new Date().toISOString(),
  };
  
  activeTrackingSessions.set(bookingId, session);
  return session;
};

/**
 * Update tracking session progress based on elapsed time
 * @param {Object} session - Tracking session
 * @returns {Object} Updated session
 */
const updateSessionProgress = (session) => {
  const elapsedMs = Date.now() - session.startTime;
  const elapsedHours = elapsedMs / (1000 * 60 * 60);
  
  // Calculate distance traveled based on average speed
  const distanceTraveled = elapsedHours * AVERAGE_SPEED_KMH;
  
  // Calculate progress (0 to 1)
  const progress = Math.min(1, distanceTraveled / session.totalDistance);
  
  // Interpolate current location
  const currentLocation = interpolateCoordinates(
    session.source,
    session.destination,
    progress
  );
  
  // Update session
  session.progress = progress;
  session.currentLocation = currentLocation;
  session.lastUpdate = new Date().toISOString();
  
  // Check if trip is completed
  if (progress >= 1) {
    session.tripStatus = 'completed';
  }
  
  return session;
};


/**
 * Generate a simulated location update
 * @param {string} bookingId - Booking ID
 * @returns {Object} Location update with coordinates, ETA, and status
 */
export const generateLocationUpdate = (bookingId) => {
  const session = getOrCreateTrackingSession(bookingId);
  
  if (!session) {
    return null;
  }
  
  // Update progress
  updateSessionProgress(session);
  
  // Calculate remaining distance
  const remainingDistance = session.totalDistance * (1 - session.progress);
  
  // Calculate ETA
  const etaInfo = calculateETA(remainingDistance);
  
  return {
    location: session.currentLocation,
    eta: etaInfo.eta,
    etaMinutes: etaInfo.etaMinutes,
    distanceRemaining: etaInfo.distanceRemaining,
    lastUpdate: session.lastUpdate,
    tripStatus: session.tripStatus,
    progress: session.progress,
  };
};

/**
 * Handle get tracking data request
 * Returns simulated location for a booking
 * @param {string} url - Request URL
 * @param {Object} params - Query params
 * @param {Array|string} match - URL match result
 * @returns {Object} Mock response with tracking data
 */
export const handleGetTrackingData = async (url, params, match) => {
  // Extract booking ID from URL
  let bookingId;
  if (Array.isArray(match) && match[1]) {
    bookingId = match[1];
  } else {
    const urlParts = url.split('/');
    bookingId = urlParts[urlParts.length - 1];
  }
  
  if (!bookingId) {
    return mockError('Booking ID is required', 'MISSING_BOOKING_ID');
  }
  
  const locationUpdate = generateLocationUpdate(bookingId);
  
  if (!locationUpdate) {
    return mockError('Booking not found or tracking not available', 'TRACKING_NOT_AVAILABLE');
  }
  
  return mockSuccess({
    ...locationUpdate,
    bookingId,
  });
};

/**
 * Handle driver location update (for driver sending their location)
 * @param {string} url - Request URL
 * @param {Object} data - Location data
 * @returns {Object} Mock response
 */
export const handlePostLocationUpdate = async (url, data) => {
  const { tripId, latitude, longitude, timestamp, accuracy, speed, heading } = data;
  
  if (!tripId) {
    return mockError('Trip ID is required', 'MISSING_TRIP_ID');
  }
  
  // In demo mode, we just acknowledge the update
  // The actual location simulation is handled by generateLocationUpdate
  return mockSuccess({
    message: 'Location update received',
    tripId,
    timestamp: timestamp || new Date().toISOString(),
  });
};

/**
 * Start tracking simulation for a booking
 * @param {string} bookingId - Booking ID
 * @returns {Object} Tracking session info
 */
export const startTrackingSimulation = (bookingId) => {
  const session = getOrCreateTrackingSession(bookingId);
  
  if (!session) {
    return { success: false, error: 'Could not start tracking' };
  }
  
  // Reset start time to now
  session.startTime = Date.now();
  session.progress = 0;
  session.currentLocation = { ...session.source };
  session.tripStatus = 'in_progress';
  
  return {
    success: true,
    bookingId,
    tripId: session.tripId,
    totalDistance: session.totalDistance,
  };
};

/**
 * Stop tracking simulation for a booking
 * @param {string} bookingId - Booking ID
 */
export const stopTrackingSimulation = (bookingId) => {
  activeTrackingSessions.delete(bookingId);
};

/**
 * Clear all tracking sessions
 */
export const clearAllTrackingSessions = () => {
  activeTrackingSessions.clear();
};

/**
 * Get all active tracking sessions
 * @returns {Array} Array of active sessions
 */
export const getActiveTrackingSessions = () => {
  return Array.from(activeTrackingSessions.values());
};

/**
 * Check if a booking has an active tracking session
 * @param {string} bookingId - Booking ID
 * @returns {boolean}
 */
export const hasActiveTracking = (bookingId) => {
  return activeTrackingSessions.has(bookingId);
};

/**
 * Register all location handlers with the interceptor
 */
export const registerLocationHandlers = () => {
  // GET /api/tracking/:bookingId - Get tracking data for a booking
  registerGetHandler(/^\/api\/tracking\/([^/]+)$/, handleGetTrackingData);
  
  // POST /api/tracking/location - Driver sends location update
  registerPostHandler('/api/tracking/location', handlePostLocationUpdate);
};

export default {
  generateLocationUpdate,
  handleGetTrackingData,
  handlePostLocationUpdate,
  startTrackingSimulation,
  stopTrackingSimulation,
  clearAllTrackingSessions,
  getActiveTrackingSessions,
  hasActiveTracking,
  registerLocationHandlers,
  interpolateCoordinates,
  LOCATION_UPDATE_INTERVAL,
};
