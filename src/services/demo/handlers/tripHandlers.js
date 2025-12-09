/**
 * Mock Trip Handlers for Demo Mode (Driver)
 * 
 * Handles trip creation, listing, PIN verification, and completion.
 * Requirements: 3.2, 3.3, 3.5, 3.6
 */

import demoStateManager from '../demoStateManager';
import { 
  generateTrip, 
  generateTripId,
  calculateFarePerSeat,
  calculateDistance,
  estimateDuration,
} from '../mockData/tripGenerator';
import { validatePIN, BookingStatuses, PaymentStatuses } from '../mockData/bookingGenerator';
import { IndianCities } from '../mockData/indianData';
import { mockSuccess, mockError, registerGetHandler, registerPostHandler, registerPutHandler } from '../mockApiInterceptor';
import { 
  validatePinOrError, 
  getTripNotFoundError, 
  getBookingNotFoundError,
  ERROR_CODES 
} from '../errorScenarios';

// Trip status constants
const TripStatuses = {
  SCHEDULED: 'scheduled',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
};

/**
 * Handle trip creation
 * Creates a new trip for the driver
 * @param {string} url - Request URL
 * @param {Object} data - Trip data
 * @returns {Object} Mock response with trip
 */
export const handleCreateTrip = async (url, data) => {
  const {
    source,
    destination,
    scheduledAt,
    availableSeats,
    farePerSeat,
    instantBooking = true,
    ladiesOnly = false,
  } = data;
  
  // Validate required fields
  if (!source || !destination) {
    return mockError('Source and destination are required', 'MISSING_FIELDS');
  }
  
  if (!scheduledAt) {
    return mockError('Scheduled date/time is required', 'MISSING_SCHEDULED_TIME');
  }
  
  // Get current user (must be driver)
  const user = demoStateManager.getCurrentUser();
  if (!user) {
    return mockError('Authentication required', 'AUTH_REQUIRED');
  }
  
  if (user.role !== 'driver') {
    return mockError('Only drivers can create trips', 'NOT_DRIVER');
  }

  
  // Parse source and destination
  const sourceCoords = source.coordinates || { lat: source.lat, lng: source.lng };
  const destCoords = destination.coordinates || { lat: destination.lat, lng: destination.lng };
  
  // Calculate distance and duration
  const distance = calculateDistance(sourceCoords, destCoords);
  const duration = estimateDuration(distance);
  
  // Calculate fare if not provided
  const calculatedFare = farePerSeat || calculateFarePerSeat(distance);
  
  // Create trip
  const tripId = generateTripId();
  const now = new Date().toISOString();
  
  const trip = {
    tripId,
    _id: `trip-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    source: {
      address: source.address || source.city,
      city: source.city,
      state: source.state,
      coordinates: sourceCoords,
    },
    destination: {
      address: destination.address || destination.city,
      city: destination.city,
      state: destination.state,
      coordinates: destCoords,
    },
    scheduledAt,
    distance,
    duration,
    availableSeats: availableSeats || user.vehicle?.seats || 4,
    totalSeats: user.vehicle?.seats || 4,
    farePerSeat: calculatedFare,
    driver: {
      _id: user._id,
      name: user.name,
      firstName: user.firstName,
      lastName: user.lastName,
      rating: user.rating || 4.5,
      totalTrips: user.totalTrips || 0,
      verified: user.verified,
    },
    driverId: user._id,
    vehicle: user.vehicle,
    status: TripStatuses.SCHEDULED,
    instantBooking,
    ladiesOnly,
    createdAt: now,
    updatedAt: now,
  };
  
  // Add trip to state
  demoStateManager.addTrip(trip);
  
  return mockSuccess({
    trip,
    message: 'Trip created successfully',
  });
};

/**
 * Handle get driver trips
 * Returns trips for current driver
 * @param {string} url - Request URL
 * @param {Object} params - Query params
 * @returns {Object} Mock response with trips
 */
export const handleGetDriverTrips = async (url, params) => {
  const user = demoStateManager.getCurrentUser();
  
  if (!user) {
    return mockError('Authentication required', 'AUTH_REQUIRED');
  }
  
  // Get trips for driver
  let trips = demoStateManager.getTripsByDriver(user._id);
  
  // Filter by status if provided
  if (params.status) {
    trips = trips.filter((t) => t.status === params.status);
  }
  
  // Sort by scheduled date
  trips.sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt));
  
  // Categorize trips
  const scheduled = trips.filter((t) => t.status === TripStatuses.SCHEDULED);
  const inProgress = trips.filter((t) => t.status === TripStatuses.IN_PROGRESS);
  const completed = trips.filter((t) => t.status === TripStatuses.COMPLETED);
  
  return mockSuccess({
    trips,
    scheduled,
    inProgress,
    completed,
    total: trips.length,
  });
};

/**
 * Handle get single trip details
 * Returns trip with bookings for driver view
 * @param {string} url - Request URL
 * @param {Object} params - Query params
 * @param {Array|string} match - URL match result
 * @returns {Object} Mock response with trip
 */
export const handleGetTripDetails = async (url, params, match) => {
  // Extract trip ID from URL
  let tripId;
  if (Array.isArray(match) && match[1]) {
    tripId = match[1];
  } else {
    const urlParts = url.split('/');
    tripId = urlParts[urlParts.length - 1];
  }
  
  if (!tripId) {
    return mockError('Trip ID is required', 'MISSING_TRIP_ID');
  }
  
  const trip = demoStateManager.getTrip(tripId);
  if (!trip) {
    return mockError('Trip not found', 'TRIP_NOT_FOUND');
  }
  
  // Get bookings for this trip
  const bookings = demoStateManager.getBookingsByTrip(tripId);
  
  // Enrich bookings with passenger info
  const enrichedBookings = bookings.map(booking => ({
    _id: booking._id,
    bookingId: booking.bookingId,
    seats: booking.seats,
    status: booking.status,
    pin: booking.pin,
    passenger: booking.passenger || {
      name: 'Demo Passenger',
      phone: '+919876543210',
    },
    verified: booking.status === BookingStatuses.IN_PROGRESS || booking.status === BookingStatuses.COMPLETED,
  }));
  
  return mockSuccess({
    trip: {
      ...trip,
      bookings: enrichedBookings,
    },
  });
};

/**
 * Handle get trip bookings
 * Returns bookings for a specific trip with passenger details
 * @param {string} url - Request URL
 * @param {Object} params - Query params
 * @param {Array|string} match - URL match result
 * @returns {Object} Mock response with bookings
 */
export const handleGetTripBookings = async (url, params, match) => {
  // Extract trip ID from URL
  let tripId;
  if (Array.isArray(match) && match[1]) {
    tripId = match[1];
  } else {
    const urlParts = url.split('/');
    tripId = urlParts[urlParts.length - 2]; // /trips/{tripId}/bookings
  }
  
  if (!tripId) {
    return mockError('Trip ID is required', 'MISSING_TRIP_ID');
  }
  
  const trip = demoStateManager.getTrip(tripId);
  if (!trip) {
    return mockError('Trip not found', 'TRIP_NOT_FOUND');
  }
  
  const bookings = demoStateManager.getBookingsByTrip(tripId);
  
  // Enrich bookings with passenger info and PIN visibility for driver
  const enrichedBookings = bookings.map(booking => ({
    ...booking,
    // Show PIN to driver for verification
    pinForVerification: booking.pin,
    passenger: booking.passenger || {
      name: 'Demo Passenger',
      phone: '+919876543210',
    },
    trip: {
      tripId: trip.tripId,
      source: trip.source,
      destination: trip.destination,
      scheduledAt: trip.scheduledAt,
    },
  }));
  
  // Categorize by status
  const confirmed = enrichedBookings.filter(b => b.status === BookingStatuses.CONFIRMED);
  const inProgress = enrichedBookings.filter(b => b.status === BookingStatuses.IN_PROGRESS);
  const completed = enrichedBookings.filter(b => b.status === BookingStatuses.COMPLETED);
  const pending = enrichedBookings.filter(b => b.status === BookingStatuses.PENDING);
  
  return mockSuccess({
    bookings: enrichedBookings,
    confirmed,
    inProgress,
    completed,
    pending,
    total: bookings.length,
    totalSeatsBooked: bookings.reduce((sum, b) => sum + b.seats, 0),
  });
};

/**
 * Handle trip start with PIN verification
 * Verifies passenger PIN and starts the trip
 * @param {string} url - Request URL
 * @param {Object} data - Verification data
 * @returns {Object} Mock response
 */
export const handleVerifyPIN = async (url, data) => {
  const { tripId, bookingId, pin } = data;
  
  if (!tripId || !bookingId || !pin) {
    return mockError('Trip ID, booking ID, and PIN are required', 'MISSING_FIELDS');
  }
  
  // Get booking
  const booking = demoStateManager.getBooking(bookingId);
  if (!booking) {
    const error = getBookingNotFoundError();
    return mockError(error.error, error.code);
  }
  
  // Verify booking belongs to trip
  if (booking.tripId !== tripId) {
    return mockError('Booking does not belong to this trip', 'INVALID_BOOKING');
  }
  
  // Validate PIN using centralized error scenarios
  const pinError = validatePinOrError(booking.pin, pin);
  if (pinError) {
    return mockError(pinError.error, pinError.code);
  }
  
  // Update booking status to in_progress
  demoStateManager.updateBookingStatus(bookingId, BookingStatuses.IN_PROGRESS);
  
  // Update trip status to in_progress if not already
  const trip = demoStateManager.getTrip(tripId);
  if (trip && trip.status === TripStatuses.SCHEDULED) {
    demoStateManager.updateTripStatus(tripId, TripStatuses.IN_PROGRESS);
  }
  
  return mockSuccess({
    message: 'PIN verified successfully. Trip started!',
    booking: demoStateManager.getBooking(bookingId),
  });
};

/**
 * Handle trip completion
 * Completes the trip and generates earnings summary
 * @param {string} url - Request URL
 * @param {Object} data - Completion data
 * @returns {Object} Mock response with earnings
 */
export const handleCompleteTrip = async (url, data) => {
  const { tripId } = data;
  
  if (!tripId) {
    return mockError('Trip ID is required', 'MISSING_TRIP_ID');
  }
  
  const trip = demoStateManager.getTrip(tripId);
  if (!trip) {
    const error = getTripNotFoundError();
    return mockError(error.error, error.code);
  }
  
  // Update trip status
  demoStateManager.updateTripStatus(tripId, TripStatuses.COMPLETED);
  
  // Get all confirmed bookings for this trip
  const bookings = demoStateManager.getBookingsByTrip(tripId);
  const confirmedBookings = bookings.filter(
    (b) => b.status === BookingStatuses.CONFIRMED || b.status === BookingStatuses.IN_PROGRESS
  );
  
  // Update all bookings to completed
  confirmedBookings.forEach((booking) => {
    demoStateManager.updateBookingStatus(booking._id, BookingStatuses.COMPLETED);
  });
  
  // Calculate earnings
  let totalEarnings = 0;
  let platformFees = 0;
  
  confirmedBookings.forEach((booking) => {
    if (booking.fareBreakdown) {
      totalEarnings += booking.fareBreakdown.driverNetEarnings;
      platformFees += booking.fareBreakdown.driverPlatformFee;
    } else {
      // Fallback calculation
      totalEarnings += booking.baseFare - (booking.platformFee || 0);
      platformFees += booking.platformFee || 0;
    }
  });
  
  // Add to driver earnings
  demoStateManager.addDriverEarnings(totalEarnings);
  
  const earningsSummary = {
    tripId,
    totalBookings: confirmedBookings.length,
    totalSeatsBooked: confirmedBookings.reduce((sum, b) => sum + b.seats, 0),
    grossEarnings: confirmedBookings.reduce((sum, b) => sum + b.baseFare, 0),
    platformFees,
    netEarnings: totalEarnings,
    completedAt: new Date().toISOString(),
  };
  
  return mockSuccess({
    message: 'Trip completed successfully',
    trip: demoStateManager.getTrip(tripId),
    earnings: earningsSummary,
  });
};

/**
 * Register all trip handlers with the interceptor
 */
export const registerTripHandlers = () => {
  // Register with /api/ prefix to match actual API calls
  registerPostHandler('/api/trips', handleCreateTrip);
  registerPostHandler('/api/trips/create', handleCreateTrip);
  registerGetHandler('/api/trips/driver', handleGetDriverTrips);
  registerGetHandler('/api/driver/trips', handleGetDriverTrips);
  registerGetHandler(/^\/api\/trips\/([^/]+)\/bookings$/, handleGetTripBookings);
  // Trip details - must be registered after bookings to avoid matching first
  registerGetHandler(/^\/api\/trips\/([^/]+)$/, handleGetTripDetails);
  registerPostHandler('/api/trips/verify-pin', handleVerifyPIN);
  registerPostHandler('/api/trips/complete', handleCompleteTrip);
  registerPutHandler(/^\/api\/trips\/([^/]+)\/complete$/, handleCompleteTrip);
  
  // Also register without /api/ prefix for backward compatibility
  registerPostHandler('/trips', handleCreateTrip);
  registerPostHandler('/trips/create', handleCreateTrip);
  registerGetHandler('/trips/driver', handleGetDriverTrips);
  registerGetHandler('/driver/trips', handleGetDriverTrips);
  registerGetHandler(/^\/trips\/([^/]+)\/bookings$/, handleGetTripBookings);
  registerGetHandler(/^\/trips\/([^/]+)$/, handleGetTripDetails);
  registerPostHandler('/trips/verify-pin', handleVerifyPIN);
  registerPostHandler('/trips/complete', handleCompleteTrip);
  registerPutHandler(/^\/trips\/([^/]+)\/complete$/, handleCompleteTrip);
};

export { TripStatuses };

export default {
  handleCreateTrip,
  handleGetDriverTrips,
  handleGetTripDetails,
  handleGetTripBookings,
  handleVerifyPIN,
  handleCompleteTrip,
  registerTripHandlers,
  TripStatuses,
};
