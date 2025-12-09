/**
 * Booking Service for HushRyd Mobile App
 * 
 * Implements booking creation, confirmation, cancellation, and retrieval.
 * Requirements: 3.5, 3.6
 */

import { get, post, put, del } from '../api';

/**
 * @typedef {Object} Location
 * @property {string} address - Location address
 * @property {Object} coordinates - GPS coordinates
 * @property {number} coordinates.lat - Latitude
 * @property {number} coordinates.lng - Longitude
 * @property {string} [landmark] - Optional landmark
 */

/**
 * @typedef {Object} BookingData
 * @property {number} seats - Number of seats to book
 * @property {Location} pickupPoint - Pickup location
 * @property {Location} dropPoint - Drop-off location
 */

/**
 * @typedef {Object} Booking
 * @property {string} id - Booking ID
 * @property {string} tripId - Associated trip ID
 * @property {string} passengerId - Passenger user ID
 * @property {number} seats - Number of seats booked
 * @property {'pending'|'confirmed'|'cancelled'|'completed'} status - Booking status
 * @property {string} pin - 4-digit verification PIN
 * @property {number} totalFare - Total fare amount
 * @property {number} platformFee - Platform fee
 * @property {Location} pickupPoint - Pickup location
 * @property {Location} dropPoint - Drop-off location
 * @property {string} [paymentId] - Payment transaction ID
 * @property {'pending'|'completed'|'refunded'} paymentStatus - Payment status
 * @property {string} createdAt - Creation timestamp
 * @property {string} updatedAt - Last update timestamp
 */

/**
 * @typedef {Object} BookingResponse
 * @property {boolean} success - Request success status
 * @property {Booking} [booking] - Booking details
 * @property {string} [error] - Error message if failed
 * @property {string} [code] - Error code if failed
 */

/**
 * @typedef {Object} BookingListResponse
 * @property {boolean} success - Request success status
 * @property {Booking[]} [bookings] - Array of bookings
 * @property {Object} [pagination] - Pagination info
 * @property {string} [error] - Error message if failed
 */

/**
 * Create a new booking for a trip
 * @param {string} tripId - Trip ID to book
 * @param {BookingData} data - Booking details
 * @returns {Promise<BookingResponse>}
 * 
 * Requirements: 3.5
 */
export const createBooking = async (tripId, data) => {
  if (!tripId) {
    return {
      success: false,
      error: 'Trip ID is required',
      code: 'INVALID_TRIP_ID',
    };
  }

  if (!data.seats || data.seats < 1) {
    return {
      success: false,
      error: 'At least 1 seat is required',
      code: 'INVALID_SEATS',
    };
  }

  if (!data.pickupPoint || !data.dropPoint) {
    return {
      success: false,
      error: 'Pickup and drop points are required',
      code: 'INVALID_LOCATION',
    };
  }

  const response = await post('/api/bookings', {
    tripId,
    seats: data.seats,
    pickupPoint: data.pickupPoint,
    dropPoint: data.dropPoint,
  });

  if (!response.success) {
    // Build a more detailed error message if validation details are available
    let errorMessage = response.error || 'Failed to create booking';
    if (response.details && Array.isArray(response.details)) {
      const detailMessages = response.details.map(d => d.message).join('. ');
      if (detailMessages) {
        errorMessage = detailMessages;
      }
    }
    
    return {
      success: false,
      error: errorMessage,
      code: response.code,
    };
  }

  return {
    success: true,
    booking: transformBooking(response.data?.booking),
  };
};

/**
 * Confirm a booking after payment
 * @param {string} bookingId - Booking ID to confirm
 * @param {string} paymentId - Payment transaction ID
 * @returns {Promise<BookingResponse>}
 * 
 * Requirements: 3.5
 */
export const confirmBooking = async (bookingId, paymentId) => {
  if (!bookingId) {
    return {
      success: false,
      error: 'Booking ID is required',
      code: 'INVALID_BOOKING_ID',
    };
  }

  if (!paymentId) {
    return {
      success: false,
      error: 'Payment ID is required',
      code: 'PAYMENT_ID_REQUIRED',
    };
  }

  const response = await put(`/api/bookings/${bookingId}/confirm`, {
    paymentId,
  });

  if (!response.success) {
    return {
      success: false,
      error: response.error || 'Failed to confirm booking',
      code: response.code,
    };
  }

  return {
    success: true,
    booking: transformBooking(response.data?.booking),
  };
};

/**
 * Cancel a booking
 * @param {string} bookingId - Booking ID to cancel
 * @param {string} [reason] - Cancellation reason
 * @returns {Promise<BookingResponse>}
 * 
 * Requirements: 3.6
 */
export const cancelBooking = async (bookingId, reason = '') => {
  if (!bookingId) {
    return {
      success: false,
      error: 'Booking ID is required',
      code: 'INVALID_BOOKING_ID',
    };
  }

  const response = await del(`/api/bookings/${bookingId}`, {
    data: { reason },
  });

  if (!response.success) {
    return {
      success: false,
      error: response.error || 'Failed to cancel booking',
      code: response.code,
    };
  }

  return {
    success: true,
    booking: transformBooking(response.data?.booking),
    refund: response.data?.refund,
  };
};

/**
 * Get passenger's bookings with pagination
 * @param {Object} params - Query parameters
 * @param {number} [params.page=1] - Page number
 * @param {number} [params.limit=20] - Items per page
 * @param {string} [params.status] - Filter by status
 * @param {string} [params.startDate] - Filter by start date
 * @param {string} [params.endDate] - Filter by end date
 * @returns {Promise<BookingListResponse>}
 * 
 * Requirements: 3.6, 9.5
 */
export const getBookings = async (params = {}) => {
  const queryParams = {
    page: params.page || 1,
    limit: params.limit || 20,
  };

  if (params.status) {
    queryParams.status = params.status;
  }
  if (params.startDate) {
    queryParams.startDate = params.startDate;
  }
  if (params.endDate) {
    queryParams.endDate = params.endDate;
  }

  const response = await get('/api/bookings', queryParams);

  if (!response.success) {
    return {
      success: false,
      error: response.error || 'Failed to get bookings',
      code: response.code,
    };
  }

  const bookings = (response.data?.bookings || []).map(transformBooking);

  return {
    success: true,
    bookings,
    pagination: response.data?.pagination || {
      page: queryParams.page,
      limit: queryParams.limit,
      total: bookings.length,
      totalPages: 1,
      hasNextPage: false,
      hasPrevPage: false,
    },
  };
};

/**
 * Get a specific booking by ID
 * @param {string} bookingId - Booking ID
 * @returns {Promise<BookingResponse>}
 * 
 * Requirements: 3.5
 */
export const getBookingById = async (bookingId) => {
  if (!bookingId) {
    return {
      success: false,
      error: 'Booking ID is required',
      code: 'INVALID_BOOKING_ID',
    };
  }

  const response = await get(`/api/bookings/${bookingId}`);

  if (!response.success) {
    return {
      success: false,
      error: response.error || 'Failed to get booking',
      code: response.code,
    };
  }

  return {
    success: true,
    booking: transformBooking(response.data?.booking),
  };
};

/**
 * Get upcoming bookings for the passenger
 * @returns {Promise<BookingListResponse>}
 * 
 * Requirements: 9.5
 */
export const getUpcomingBookings = async () => {
  const response = await get('/api/bookings/upcoming');

  if (!response.success) {
    return {
      success: false,
      error: response.error || 'Failed to get upcoming bookings',
      code: response.code,
    };
  }

  const bookings = (response.data?.bookings || []).map(transformBooking);

  return {
    success: true,
    bookings,
  };
};

/**
 * Submit rating for a completed booking
 * @param {string} bookingId - Booking ID
 * @param {number} rating - Rating (1-5)
 * @param {string} [feedback] - Optional feedback text
 * @returns {Promise<BookingResponse>}
 */
export const submitRating = async (bookingId, rating, feedback = '') => {
  if (!bookingId) {
    return {
      success: false,
      error: 'Booking ID is required',
      code: 'INVALID_BOOKING_ID',
    };
  }

  if (!rating || rating < 1 || rating > 5) {
    return {
      success: false,
      error: 'Rating must be between 1 and 5',
      code: 'INVALID_RATING',
    };
  }

  const response = await post(`/api/bookings/${bookingId}/rating`, {
    rating,
    feedback,
  });

  if (!response.success) {
    return {
      success: false,
      error: response.error || 'Failed to submit rating',
      code: response.code,
    };
  }

  return {
    success: true,
    booking: transformBooking(response.data?.booking),
  };
};

/**
 * Transform API booking response to mobile app format
 * Handles both real API format (tripId as object) and demo mode format (trip as object)
 * @param {Object} booking - Raw booking from API
 * @returns {Booking}
 */
const transformBooking = (booking) => {
  if (!booking) return null;

  // Handle trip data from either tripId (real API) or trip (demo mode)
  const tripData = booking.trip || (typeof booking.tripId === 'object' ? booking.tripId : null);
  
  // Extract trip ID string
  const tripIdStr = booking.tripId?._id || booking.tripId || tripData?.tripId;

  // Build trip object from available data
  let trip = null;
  if (tripData) {
    trip = {
      id: tripData._id || tripData.tripId,
      tripId: tripData.tripId,
      source: tripData.source,
      destination: tripData.destination,
      departureTime: tripData.scheduledAt || tripData.departureTime,
      status: tripData.status,
      driver: tripData.driver || (tripData.driverId ? {
        name: tripData.driverId.name || 'Unknown',
        photo: tripData.driverId.photo,
        rating: tripData.driverId.rating,
      } : null),
      vehicle: tripData.vehicle,
    };
  }

  // Handle passenger data
  const passengerData = booking.passenger || (typeof booking.passengerId === 'object' ? booking.passengerId : null);

  return {
    id: booking._id || booking.id,
    bookingId: booking.bookingId,
    tripId: tripIdStr,
    trip,
    passengerId: booking.passengerId?._id || booking.passengerId,
    passenger: passengerData ? {
      name: passengerData.name,
      phone: passengerData.phone,
    } : null,
    seats: booking.seats,
    status: booking.status,
    pin: booking.pin,
    verificationCode: booking.verificationCode || booking.pin,
    totalFare: booking.totalFare,
    baseFare: booking.baseFare,
    platformFee: booking.platformFee,
    fareBreakdown: booking.fareBreakdown,
    pickupPoint: booking.pickupPoint,
    dropPoint: booking.dropPoint,
    paymentId: booking.paymentId,
    paymentStatus: booking.paymentStatus,
    rating: booking.rating,
    feedback: booking.feedback,
    isUpcomingSoon: booking.isUpcomingSoon,
    createdAt: booking.createdAt,
    updatedAt: booking.updatedAt,
    scheduledAt: booking.scheduledAt,
    completedAt: booking.completedAt,
    cancelledAt: booking.cancelledAt,
    cancellationReason: booking.cancellationReason,
  };
};

/**
 * Validate booking PIN format
 * @param {string} pin - PIN to validate
 * @returns {boolean} - True if valid 4-digit PIN
 */
export const isValidPIN = (pin) => {
  if (!pin || typeof pin !== 'string') return false;
  return /^\d{4}$/.test(pin);
};

/**
 * Check if a booking has a valid PIN
 * @param {Booking} booking - Booking object
 * @returns {boolean} - True if booking has valid PIN
 */
export const hasValidPIN = (booking) => {
  return booking && isValidPIN(booking.pin);
};

export default {
  createBooking,
  confirmBooking,
  cancelBooking,
  getBookings,
  getBookingById,
  getUpcomingBookings,
  submitRating,
  isValidPIN,
  hasValidPIN,
};
