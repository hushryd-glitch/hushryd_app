/**
 * Mock Tracking Handlers for Demo Mode
 * 
 * Handles live tracking, location updates, and trip status.
 * Requirements: 7.1, 7.2, 7.3
 */

import demoStateManager from '../demoStateManager';
import { mockSuccess, mockError, registerGetHandler, registerPostHandler } from '../mockApiInterceptor';

// In-memory tracking state
let trackingState = new Map();

/**
 * Generate simulated driver location along a route
 * @param {Object} source - Source coordinates
 * @param {Object} destination - Destination coordinates
 * @param {number} progress - Progress percentage (0-100)
 * @returns {Object} Current location
 */
const interpolateLocation = (source, destination, progress) => {
  const fraction = progress / 100;
  return {
    lat: source.lat + (destination.lat - source.lat) * fraction,
    lng: source.lng + (destination.lng - source.lng) * fraction,
  };
};

/**
 * Handle get tracking info for a booking
 * @param {string} url - Request URL
 * @param {Object} params - Query params
 * @param {Array|string} match - URL match result
 * @returns {Object} Mock response with tracking data
 */
export const handleGetTracking = async (url, params, match) => {
  // Extract booking ID from URL
  let bookingId;
  if (Array.isArray(match) && match[1]) {
    bookingId = match[1];
  } else {
    const urlParts = url.split('/');
    bookingId = urlParts[urlParts.length - 1];
  }
  
  if (!bookingId) {
    return mockError('Booking ID is required', 'BOOKING_ID_REQUIRED');
  }
  
  const booking = demoStateManager.getBooking(bookingId);
  if (!booking) {
    return mockError('Booking not found', 'BOOKING_NOT_FOUND');
  }
  
  const trip = demoStateManager.getTrip(booking.tripId);
  if (!trip) {
    return mockError('Trip not found', 'TRIP_NOT_FOUND');
  }
  
  // Get or create tracking state
  let tracking = trackingState.get(bookingId);
  if (!tracking) {
    tracking = {
      bookingId,
      tripId: booking.tripId,
      progress: 0,
      status: trip.status === 'in_progress' ? 'active' : 'waiting',
      lastUpdate: new Date().toISOString(),
    };
    trackingState.set(bookingId, tracking);
  }
  
  // Simulate progress if trip is in progress
  if (trip.status === 'in_progress' && tracking.progress < 100) {
    tracking.progress = Math.min(tracking.progress + Math.random() * 5, 100);
    tracking.lastUpdate = new Date().toISOString();
    trackingState.set(bookingId, tracking);
  }
  
  // Calculate current driver location
  const sourceCoords = trip.source.coordinates;
  const destCoords = trip.destination.coordinates;
  const currentLocation = interpolateLocation(sourceCoords, destCoords, tracking.progress);
  
  // Calculate ETA
  const remainingProgress = 100 - tracking.progress;
  const etaMinutes = Math.round((trip.duration * remainingProgress) / 100);
  
  return mockSuccess({
    bookingId,
    tripId: booking.tripId,
    status: tracking.status,
    progress: Math.round(tracking.progress),
    driver: {
      name: trip.driver.name,
      phone: '+919876543220',
      rating: trip.driver.rating,
      photo: null,
      currentLocation,
    },
    vehicle: trip.vehicle,
    pickup: trip.source,
    dropoff: trip.destination,
    eta: {
      minutes: etaMinutes,
      distance: Math.round((trip.distance * remainingProgress) / 100),
    },
    lastUpdate: tracking.lastUpdate,
  });
};


/**
 * Handle driver location update
 * @param {string} url - Request URL
 * @param {Object} data - Location data
 * @returns {Object} Mock response
 */
export const handleUpdateLocation = async (url, data) => {
  const { tripId, coordinates } = data;
  
  if (!tripId) {
    return mockError('Trip ID is required', 'TRIP_ID_REQUIRED');
  }
  
  if (!coordinates || !coordinates.lat || !coordinates.lng) {
    return mockError('Valid coordinates are required', 'INVALID_COORDINATES');
  }
  
  const trip = demoStateManager.getTrip(tripId);
  if (!trip) {
    return mockError('Trip not found', 'TRIP_NOT_FOUND');
  }
  
  // Update tracking state for all bookings on this trip
  const bookings = demoStateManager.getBookingsByTrip(tripId);
  bookings.forEach(booking => {
    let tracking = trackingState.get(booking._id);
    if (tracking) {
      tracking.lastUpdate = new Date().toISOString();
      tracking.driverLocation = coordinates;
      trackingState.set(booking._id, tracking);
    }
  });
  
  return mockSuccess({
    tripId,
    location: coordinates,
    timestamp: new Date().toISOString(),
    message: 'Location updated successfully',
  });
};

/**
 * Handle start trip tracking
 * @param {string} url - Request URL
 * @param {Object} data - Trip data
 * @returns {Object} Mock response
 */
export const handleStartTracking = async (url, data) => {
  const { tripId, bookingId } = data;
  
  if (!tripId && !bookingId) {
    return mockError('Trip ID or Booking ID is required', 'ID_REQUIRED');
  }
  
  let trip;
  if (tripId) {
    trip = demoStateManager.getTrip(tripId);
  } else if (bookingId) {
    const booking = demoStateManager.getBooking(bookingId);
    if (booking) {
      trip = demoStateManager.getTrip(booking.tripId);
    }
  }
  
  if (!trip) {
    return mockError('Trip not found', 'TRIP_NOT_FOUND');
  }
  
  // Initialize tracking for all bookings
  const bookings = demoStateManager.getBookingsByTrip(trip.tripId);
  bookings.forEach(booking => {
    trackingState.set(booking._id, {
      bookingId: booking._id,
      tripId: trip.tripId,
      progress: 0,
      status: 'active',
      lastUpdate: new Date().toISOString(),
      driverLocation: trip.source.coordinates,
    });
  });
  
  return mockSuccess({
    tripId: trip.tripId,
    status: 'tracking_started',
    message: 'Live tracking started',
  });
};

/**
 * Handle stop trip tracking
 * @param {string} url - Request URL
 * @param {Object} data - Trip data
 * @returns {Object} Mock response
 */
export const handleStopTracking = async (url, data) => {
  const { tripId, bookingId } = data;
  
  if (bookingId) {
    trackingState.delete(bookingId);
  } else if (tripId) {
    const bookings = demoStateManager.getBookingsByTrip(tripId);
    bookings.forEach(booking => {
      trackingState.delete(booking._id);
    });
  }
  
  return mockSuccess({
    message: 'Tracking stopped',
  });
};

/**
 * Handle share location link generation
 * @param {string} url - Request URL
 * @param {Object} data - Share data
 * @returns {Object} Mock response with share link
 */
export const handleShareLocation = async (url, data) => {
  const { bookingId, expiresIn = 3600 } = data;
  
  if (!bookingId) {
    return mockError('Booking ID is required', 'BOOKING_ID_REQUIRED');
  }
  
  const booking = demoStateManager.getBooking(bookingId);
  if (!booking) {
    return mockError('Booking not found', 'BOOKING_NOT_FOUND');
  }
  
  // Generate mock share token
  const shareToken = `share-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  const expiresAt = new Date(Date.now() + expiresIn * 1000).toISOString();
  
  return mockSuccess({
    shareToken,
    shareUrl: `https://hushryd.com/track/share/${shareToken}`,
    expiresAt,
    bookingId,
  });
};

/**
 * Register all tracking handlers with the interceptor
 */
export const registerTrackingHandlers = () => {
  // Register with /api/ prefix
  registerGetHandler(/^\/api\/tracking\/([^/]+)$/, handleGetTracking);
  registerGetHandler(/^\/api\/bookings\/([^/]+)\/tracking$/, handleGetTracking);
  registerPostHandler('/api/tracking/location', handleUpdateLocation);
  registerPostHandler('/api/tracking/start', handleStartTracking);
  registerPostHandler('/api/tracking/stop', handleStopTracking);
  registerPostHandler('/api/tracking/share', handleShareLocation);
  
  // Also register without /api/ prefix
  registerGetHandler(/^\/tracking\/([^/]+)$/, handleGetTracking);
  registerGetHandler(/^\/bookings\/([^/]+)\/tracking$/, handleGetTracking);
  registerPostHandler('/tracking/location', handleUpdateLocation);
  registerPostHandler('/tracking/start', handleStartTracking);
  registerPostHandler('/tracking/stop', handleStopTracking);
  registerPostHandler('/tracking/share', handleShareLocation);
};

/**
 * Clear all tracking state (for testing)
 */
export const clearTrackingState = () => {
  trackingState.clear();
};

/**
 * Get tracking state for a booking (for testing)
 * @param {string} bookingId - Booking ID
 * @returns {Object|null} Tracking state
 */
export const getTrackingState = (bookingId) => {
  return trackingState.get(bookingId) || null;
};

export default {
  handleGetTracking,
  handleUpdateLocation,
  handleStartTracking,
  handleStopTracking,
  handleShareLocation,
  registerTrackingHandlers,
  clearTrackingState,
  getTrackingState,
};
