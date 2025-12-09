/**
 * Mock Booking Handlers for Demo Mode
 * 
 * Handles booking creation, confirmation, listing, and cancellation.
 * Requirements: 2.3, 2.4, 2.5, 3.4
 */

import demoStateManager from '../demoStateManager';
import { 
  generateBooking, 
  BookingStatuses, 
  PaymentStatuses,
  updateBookingStatus as updateBookingStatusUtil,
} from '../mockData/bookingGenerator';
import { mockSuccess, mockError, registerGetHandler, registerPostHandler, registerPutHandler } from '../mockApiInterceptor';
import { 
  isTripFull, 
  getTripFullError, 
  getBookingNotFoundError,
  getTripNotFoundError,
  ERROR_CODES 
} from '../errorScenarios';

/**
 * Handle booking creation
 * Creates a new booking with PIN and fare breakdown
 * @param {string} url - Request URL
 * @param {Object} data - Booking data
 * @returns {Object} Mock response with booking
 */
export const handleCreateBooking = async (url, data) => {
  const { tripId, seats = 1, pickupPoint, dropPoint } = data;
  
  if (!tripId) {
    return mockError('Trip ID is required', 'MISSING_TRIP_ID');
  }
  
  // Get trip from state
  const trip = demoStateManager.getTrip(tripId);
  
  if (!trip) {
    const error = getTripNotFoundError();
    return mockError(error.error, error.code);
  }
  
  // Check available seats
  if (isTripFull(trip) || trip.availableSeats < seats) {
    const error = getTripFullError();
    return mockError(error.error, error.code);
  }
  
  // Get current user
  const user = demoStateManager.getCurrentUser();
  if (!user) {
    return mockError('Authentication required', 'AUTH_REQUIRED');
  }
  
  // Create booking
  const booking = generateBooking({
    tripId,
    passengerId: user._id,
    seats,
    farePerSeat: trip.farePerSeat,
    trip,
    status: BookingStatuses.PENDING,
    paymentStatus: PaymentStatuses.PENDING,
  });
  
  // Override pickup/drop if provided
  if (pickupPoint) booking.pickupPoint = pickupPoint;
  if (dropPoint) booking.dropPoint = dropPoint;
  
  // Add booking to state
  demoStateManager.addBooking(booking);
  
  // Update trip available seats
  demoStateManager.updateTripSeats(tripId, trip.availableSeats - seats);
  
  return mockSuccess({
    booking,
    message: 'Booking created successfully',
  });
};


/**
 * Handle booking confirmation (payment)
 * Updates booking status to confirmed
 * @param {string} url - Request URL
 * @param {Object} data - Confirmation data
 * @returns {Object} Mock response with updated booking
 */
export const handleConfirmBooking = async (url, data) => {
  const { bookingId, paymentMethod = 'card' } = data;
  
  if (!bookingId) {
    return mockError('Booking ID is required', 'MISSING_BOOKING_ID');
  }
  
  // Get booking from state
  const booking = demoStateManager.getBooking(bookingId);
  
  if (!booking) {
    return mockError('Booking not found', 'BOOKING_NOT_FOUND');
  }
  
  if (booking.status !== BookingStatuses.PENDING) {
    return mockError('Booking cannot be confirmed', 'INVALID_STATUS');
  }
  
  // Update booking status
  demoStateManager.updateBookingStatus(bookingId, BookingStatuses.CONFIRMED);
  demoStateManager.updateBookingPaymentStatus(bookingId, PaymentStatuses.COMPLETED);
  
  // Get updated booking
  const updatedBooking = demoStateManager.getBooking(bookingId);
  updatedBooking.paymentMethod = paymentMethod;
  
  return mockSuccess({
    booking: updatedBooking,
    message: 'Payment successful. Booking confirmed!',
  });
};

/**
 * Handle get booking list
 * Returns bookings for current user
 * @param {string} url - Request URL
 * @param {Object} params - Query params
 * @returns {Object} Mock response with bookings
 */
export const handleGetBookings = async (url, params) => {
  const user = demoStateManager.getCurrentUser();
  
  if (!user) {
    return mockError('Authentication required', 'AUTH_REQUIRED');
  }
  
  // Get bookings for user
  let bookings = demoStateManager.getBookingsByPassenger(user._id);
  
  // Filter by status if provided (support comma-separated statuses)
  if (params.status) {
    const statusList = params.status.split(',').map(s => s.trim().toLowerCase());
    bookings = bookings.filter((b) => statusList.includes(b.status.toLowerCase()));
  }
  
  // Sort by created date (newest first)
  bookings.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  
  // Pagination
  const page = parseInt(params.page, 10) || 1;
  const limit = parseInt(params.limit, 10) || 20;
  const offset = (page - 1) * limit;
  const paginatedBookings = bookings.slice(offset, offset + limit);
  const totalPages = Math.ceil(bookings.length / limit);
  
  // Enrich bookings with trip data
  const enrichedBookings = paginatedBookings.map(booking => {
    const trip = demoStateManager.getTrip(booking.tripId);
    return {
      ...booking,
      trip: trip ? {
        tripId: trip.tripId,
        source: trip.source,
        destination: trip.destination,
        scheduledAt: trip.scheduledAt,
        status: trip.status,
        driver: trip.driver,
        vehicle: trip.vehicle,
      } : null,
    };
  });
  
  // Categorize bookings
  const upcoming = bookings.filter((b) => 
    b.status === BookingStatuses.CONFIRMED || b.status === BookingStatuses.PENDING
  );
  const completed = bookings.filter((b) => b.status === BookingStatuses.COMPLETED);
  const cancelled = bookings.filter((b) => b.status === BookingStatuses.CANCELLED);
  
  return mockSuccess({
    bookings: enrichedBookings,
    upcoming,
    completed,
    cancelled,
    total: bookings.length,
    pagination: {
      page,
      limit,
      total: bookings.length,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  });
};

/**
 * Handle get single booking
 * Returns booking details
 * @param {string} url - Request URL
 * @param {Object} params - Query params
 * @param {Array|string} match - URL match result
 * @returns {Object} Mock response with booking
 */
export const handleGetBooking = async (url, params, match) => {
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
  
  const booking = demoStateManager.getBooking(bookingId);
  
  if (!booking) {
    return mockError('Booking not found', 'BOOKING_NOT_FOUND');
  }
  
  // Get associated trip details
  const trip = demoStateManager.getTrip(booking.tripId);
  
  return mockSuccess({
    booking: {
      ...booking,
      trip,
    },
  });
};

/**
 * Handle booking cancellation
 * Updates booking status to cancelled
 * @param {string} url - Request URL
 * @param {Object} data - Cancellation data
 * @returns {Object} Mock response with updated booking
 */
export const handleCancelBooking = async (url, data) => {
  const { bookingId, reason } = data;
  
  if (!bookingId) {
    return mockError('Booking ID is required', 'MISSING_BOOKING_ID');
  }
  
  const booking = demoStateManager.getBooking(bookingId);
  
  if (!booking) {
    return mockError('Booking not found', 'BOOKING_NOT_FOUND');
  }
  
  // Can only cancel pending or confirmed bookings
  if (booking.status !== BookingStatuses.PENDING && booking.status !== BookingStatuses.CONFIRMED) {
    return mockError('Booking cannot be cancelled', 'INVALID_STATUS');
  }
  
  // Update booking status
  demoStateManager.updateBookingStatus(bookingId, BookingStatuses.CANCELLED);
  
  // Refund if payment was completed
  if (booking.paymentStatus === PaymentStatuses.COMPLETED) {
    demoStateManager.updateBookingPaymentStatus(bookingId, PaymentStatuses.REFUNDED);
  }
  
  // Restore trip seats
  const trip = demoStateManager.getTrip(booking.tripId);
  if (trip) {
    demoStateManager.updateTripSeats(booking.tripId, trip.availableSeats + booking.seats);
  }
  
  const updatedBooking = demoStateManager.getBooking(bookingId);
  updatedBooking.cancellationReason = reason;
  
  return mockSuccess({
    booking: updatedBooking,
    message: 'Booking cancelled successfully',
  });
};

/**
 * Handle PIN verification for a booking
 * Verifies passenger PIN and updates booking status
 * @param {string} url - Request URL
 * @param {Object} data - Verification data
 * @param {Array|string} match - URL match result
 * @returns {Object} Mock response
 */
export const handleVerifyBookingPIN = async (url, data, match) => {
  // Extract booking ID from URL
  let bookingId;
  if (Array.isArray(match) && match[1]) {
    bookingId = match[1];
  } else {
    const urlParts = url.split('/');
    // URL format: /bookings/{bookingId}/verify-pin
    bookingId = urlParts[urlParts.length - 2];
  }
  
  const { pin } = data;
  
  if (!bookingId) {
    return mockError('Booking ID is required', 'MISSING_BOOKING_ID');
  }
  
  if (!pin) {
    return mockError('PIN is required', 'MISSING_PIN');
  }
  
  // Get booking from state
  const booking = demoStateManager.getBooking(bookingId);
  
  if (!booking) {
    return mockError('Booking not found', 'BOOKING_NOT_FOUND');
  }
  
  // Verify PIN
  if (booking.pin !== pin) {
    return mockError('Invalid PIN. Please try again.', 'INVALID_PIN');
  }
  
  // Update booking status to in_progress
  demoStateManager.updateBookingStatus(bookingId, BookingStatuses.IN_PROGRESS);
  
  // Get updated booking
  const updatedBooking = demoStateManager.getBooking(bookingId);
  
  return mockSuccess({
    message: 'PIN verified successfully',
    booking: updatedBooking,
    verified: true,
  });
};

/**
 * Register all booking handlers with the interceptor
 */
export const registerBookingHandlers = () => {
  // Register with /api/ prefix to match actual API calls
  registerPostHandler('/api/bookings', handleCreateBooking);
  registerPostHandler('/api/bookings/create', handleCreateBooking);
  registerPostHandler('/api/bookings/confirm', handleConfirmBooking);
  registerPostHandler('/api/bookings/cancel', handleCancelBooking);
  registerGetHandler('/api/bookings', handleGetBookings);
  registerGetHandler('/api/bookings/my', handleGetBookings);
  registerGetHandler('/api/bookings/upcoming', handleGetBookings);
  registerGetHandler(/^\/api\/bookings\/([^/]+)\/verify-pin$/, handleVerifyBookingPIN);
  registerPostHandler(/^\/api\/bookings\/([^/]+)\/verify-pin$/, handleVerifyBookingPIN);
  registerGetHandler(/^\/api\/bookings\/([^/]+)$/, handleGetBooking);
  registerGetHandler(/^\/api\/bookings\/([^/]+)\/confirm$/, handleConfirmBooking);
  registerPutHandler(/^\/api\/bookings\/([^/]+)\/confirm$/, handleConfirmBooking);
  
  // Also register without /api/ prefix for backward compatibility
  registerPostHandler('/bookings', handleCreateBooking);
  registerPostHandler('/bookings/create', handleCreateBooking);
  registerPostHandler('/bookings/confirm', handleConfirmBooking);
  registerPostHandler('/bookings/cancel', handleCancelBooking);
  registerGetHandler('/bookings', handleGetBookings);
  registerGetHandler('/bookings/my', handleGetBookings);
  registerPostHandler(/^\/bookings\/([^/]+)\/verify-pin$/, handleVerifyBookingPIN);
  registerGetHandler(/^\/bookings\/([^/]+)$/, handleGetBooking);
};

export default {
  handleCreateBooking,
  handleConfirmBooking,
  handleGetBookings,
  handleGetBooking,
  handleCancelBooking,
  handleVerifyBookingPIN,
  registerBookingHandlers,
};
