/**
 * Booking Generator for Demo Mode
 * 
 * Generates realistic mock bookings with 4-digit PINs and fare breakdowns.
 * Uses the same fare calculation logic as production.
 * Requirements: 2.3, 3.4
 */

import { PLATFORM_FEE, calculateBookingFare as calculateFare } from '../fareCalculation';

// Counter for generating unique booking IDs
let bookingIdCounter = 1;

/**
 * Generate a unique booking ID
 * @returns {string} Unique booking ID in format BK-YYYY-NNNNNN
 */
export const generateBookingId = () => {
  const year = new Date().getFullYear();
  const id = String(bookingIdCounter++).padStart(6, '0');
  return `BK-${year}-${id}`;
};

/**
 * Reset booking ID counter (useful for testing)
 */
export const resetBookingIdCounter = () => {
  bookingIdCounter = 1;
};

/**
 * Generate a unique 4-digit PIN
 * @returns {string} 4-digit PIN string
 */
export const generatePIN = () => {
  // Generate random 4-digit number (1000-9999)
  const pin = Math.floor(1000 + Math.random() * 9000);
  return String(pin);
};

/**
 * Calculate booking fare with platform fees
 * Uses centralized fare calculation service to match production logic
 * 
 * @param {number} farePerSeat - Base fare per seat set by driver
 * @param {number} seats - Number of seats being booked
 * @returns {Object} Fare breakdown with all components
 */
export const calculateBookingFare = (farePerSeat, seats) => {
  const fareResult = calculateFare(farePerSeat, seats);
  
  return {
    ...fareResult,
    farePerSeat,
    seats,
  };
};


/**
 * Booking status options
 */
export const BookingStatuses = {
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
};

/**
 * Payment status options
 */
export const PaymentStatuses = {
  PENDING: 'pending',
  COMPLETED: 'completed',
  FAILED: 'failed',
  REFUNDED: 'refunded',
};

/**
 * Generate a single mock booking
 * @param {Object} options - Booking options
 * @param {string} options.tripId - Trip ID (required)
 * @param {string} options.passengerId - Passenger ID (required)
 * @param {number} options.seats - Number of seats (default 1)
 * @param {number} options.farePerSeat - Fare per seat (required)
 * @param {Object} options.trip - Full trip object for additional details
 * @param {string} options.status - Booking status (default 'pending')
 * @param {string} options.paymentStatus - Payment status (default 'pending')
 * @returns {Object} Complete booking object
 */
export const generateBooking = (options = {}) => {
  const {
    tripId,
    passengerId,
    seats = 1,
    farePerSeat,
    trip = null,
    status = BookingStatuses.PENDING,
    paymentStatus = PaymentStatuses.PENDING,
  } = options;
  
  if (!tripId) {
    throw new Error('tripId is required for booking generation');
  }
  
  if (!passengerId) {
    throw new Error('passengerId is required for booking generation');
  }
  
  if (!farePerSeat || farePerSeat <= 0) {
    throw new Error('farePerSeat must be a positive number');
  }
  
  const fareBreakdown = calculateBookingFare(farePerSeat, seats);
  const pin = generatePIN();
  const bookingId = generateBookingId();
  const now = new Date().toISOString();
  
  const booking = {
    _id: `booking-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    bookingId,
    tripId,
    passengerId,
    seats,
    status,
    pin,
    // Fare details
    farePerSeat,
    baseFare: fareBreakdown.baseFare,
    platformFee: fareBreakdown.passengerPlatformFee,
    totalFare: fareBreakdown.totalPassengerPays,
    fareBreakdown,
    // Payment
    paymentStatus,
    paymentMethod: null,
    // Timestamps
    createdAt: now,
    updatedAt: now,
  };
  
  // Add trip-related details if trip object provided
  if (trip) {
    booking.pickupPoint = trip.source;
    booking.dropPoint = trip.destination;
    booking.scheduledAt = trip.scheduledAt;
    booking.driver = trip.driver;
    booking.vehicle = trip.vehicle;
  }
  
  return booking;
};

/**
 * Generate multiple mock bookings with varied statuses
 * @param {number} count - Number of bookings to generate
 * @param {Object} options - Base options for all bookings
 * @returns {Array} Array of booking objects
 */
export const generateBookings = (count = 5, options = {}) => {
  const bookings = [];
  const statuses = [
    BookingStatuses.CONFIRMED,
    BookingStatuses.COMPLETED,
    BookingStatuses.CANCELLED,
    BookingStatuses.PENDING,
    BookingStatuses.IN_PROGRESS,
  ];
  
  for (let i = 0; i < count; i++) {
    const status = statuses[i % statuses.length];
    const paymentStatus = status === BookingStatuses.CANCELLED
      ? PaymentStatuses.REFUNDED
      : status === BookingStatuses.PENDING
        ? PaymentStatuses.PENDING
        : PaymentStatuses.COMPLETED;
    
    bookings.push(
      generateBooking({
        ...options,
        status,
        paymentStatus,
      })
    );
  }
  
  return bookings;
};

/**
 * Validate a PIN against a booking
 * @param {Object} booking - Booking object
 * @param {string} enteredPin - PIN entered by driver
 * @returns {Object} Validation result
 */
export const validatePIN = (booking, enteredPin) => {
  if (!booking || !booking.pin) {
    return {
      valid: false,
      error: 'Invalid booking',
      code: 'INVALID_BOOKING',
    };
  }
  
  if (!enteredPin || enteredPin.length !== 4) {
    return {
      valid: false,
      error: 'PIN must be 4 digits',
      code: 'INVALID_PIN_FORMAT',
    };
  }
  
  if (booking.pin !== enteredPin) {
    return {
      valid: false,
      error: 'Invalid PIN. Please try again.',
      code: 'INVALID_PIN',
    };
  }
  
  return {
    valid: true,
    error: null,
    code: null,
  };
};

/**
 * Update booking status and related fields
 * @param {Object} booking - Booking to update
 * @param {string} newStatus - New status
 * @returns {Object} Updated booking
 */
export const updateBookingStatus = (booking, newStatus) => {
  const updated = { ...booking };
  updated.status = newStatus;
  updated.updatedAt = new Date().toISOString();
  
  // Update payment status based on booking status
  if (newStatus === BookingStatuses.CONFIRMED) {
    updated.paymentStatus = PaymentStatuses.COMPLETED;
  } else if (newStatus === BookingStatuses.CANCELLED) {
    if (updated.paymentStatus === PaymentStatuses.COMPLETED) {
      updated.paymentStatus = PaymentStatuses.REFUNDED;
    }
  }
  
  return updated;
};

// Re-export PLATFORM_FEE from fareCalculation for backward compatibility
export { PLATFORM_FEE };

export default {
  generateBookingId,
  resetBookingIdCounter,
  generatePIN,
  calculateBookingFare,
  generateBooking,
  generateBookings,
  validatePIN,
  updateBookingStatus,
  BookingStatuses,
  PaymentStatuses,
  PLATFORM_FEE,
};
