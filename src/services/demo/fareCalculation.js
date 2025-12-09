/**
 * Demo Mode Fare Calculation Service
 * 
 * Replicates the production fare calculation logic for demo mode.
 * Platform fee is ₹15 per seat for both passengers and drivers.
 * 
 * This matches the backend/src/services/fareCalculation.js implementation.
 */

const PLATFORM_FEE = {
  DRIVER_FEE_PER_SEAT: 15,    // ₹15 deducted from driver per seat
  PASSENGER_FEE_PER_SEAT: 15  // ₹15 charged to passenger per seat
};

/**
 * Calculate booking fare with platform fees
 * 
 * @param {number} farePerSeat - Base fare per seat set by driver
 * @param {number} seats - Number of seats being booked
 * @returns {Object} Fare breakdown with all components
 */
function calculateBookingFare(farePerSeat, seats) {
  const baseFare = farePerSeat * seats;
  const passengerPlatformFee = PLATFORM_FEE.PASSENGER_FEE_PER_SEAT * seats;
  const totalPassengerPays = baseFare + passengerPlatformFee;
  
  const driverPlatformFee = PLATFORM_FEE.DRIVER_FEE_PER_SEAT * seats;
  const driverNetEarnings = baseFare - driverPlatformFee;
  
  return {
    baseFare,
    passengerPlatformFee,
    totalPassengerPays,
    driverPlatformFee,
    driverNetEarnings
  };
}

/**
 * Calculate fare per seat based on distance
 * Used for generating realistic mock trip fares
 * 
 * @param {number} distanceKm - Distance in kilometers
 * @returns {number} Fare per seat in INR
 */
function calculateFarePerSeat(distanceKm) {
  // Base rate: ₹2 per km with minimum ₹50
  const baseRate = 2;
  const minimumFare = 50;
  const calculatedFare = Math.ceil(distanceKm * baseRate);
  return Math.max(calculatedFare, minimumFare);
}

/**
 * Calculate driver earnings summary for completed trips
 * 
 * @param {Array} bookings - Array of confirmed bookings for a trip
 * @returns {Object} Earnings summary
 */
function calculateEarningsSummary(bookings) {
  const confirmedBookings = bookings.filter(b => b.status === 'confirmed' || b.status === 'completed');
  
  let totalSeats = 0;
  let totalBaseFare = 0;
  let totalPlatformFee = 0;
  
  confirmedBookings.forEach(booking => {
    totalSeats += booking.seats || 1;
    totalBaseFare += booking.baseFare || (booking.farePerSeat * (booking.seats || 1));
  });
  
  totalPlatformFee = PLATFORM_FEE.DRIVER_FEE_PER_SEAT * totalSeats;
  const netEarnings = totalBaseFare - totalPlatformFee;
  
  return {
    totalBookings: confirmedBookings.length,
    totalSeats,
    totalBaseFare,
    totalPlatformFee,
    netEarnings
  };
}

export {
  PLATFORM_FEE,
  calculateBookingFare,
  calculateFarePerSeat,
  calculateEarningsSummary
};

export default {
  PLATFORM_FEE,
  calculateBookingFare,
  calculateFarePerSeat,
  calculateEarningsSummary
};
