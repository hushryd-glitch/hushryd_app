/**
 * Ride Display Utilities
 * 
 * Pure functions for extracting and validating ride display data.
 * These functions are separated from React Native components for testability.
 * 
 * Requirements: 3.3
 */

/**
 * Extract display data from ride for testing and rendering
 * @param {Object} ride - Ride object
 * @returns {Object} Display data with required fields
 */
const extractRideDisplayData = (ride) => {
  return {
    driverName: ride?.driver?.name || null,
    vehicleType: ride?.vehicle?.type || null,
    departureTime: ride?.departureTime || null,
    availableSeats: ride?.availableSeats ?? null,
    farePerSeat: ride?.farePerSeat ?? ride?.fare ?? null,
  };
};

/**
 * Validate that a ride object has all required display fields
 * @param {Object} ride - Ride object to validate
 * @returns {Object} Validation result with isValid flag and missing fields
 */
const validateRideDisplayData = (ride) => {
  const displayData = extractRideDisplayData(ride);
  const missingFields = [];

  if (displayData.driverName === null || displayData.driverName === undefined) {
    missingFields.push('driverName');
  }
  if (displayData.vehicleType === null || displayData.vehicleType === undefined) {
    missingFields.push('vehicleType');
  }
  if (displayData.departureTime === null || displayData.departureTime === undefined) {
    missingFields.push('departureTime');
  }
  if (displayData.availableSeats === null || displayData.availableSeats === undefined) {
    missingFields.push('availableSeats');
  }
  if (displayData.farePerSeat === null || displayData.farePerSeat === undefined) {
    missingFields.push('farePerSeat');
  }

  return {
    isValid: missingFields.length === 0,
    missingFields,
    displayData,
  };
};

/**
 * Format date/time for display
 * @param {string} dateString - ISO date string
 * @returns {Object} Formatted date and time
 */
const formatDateTime = (dateString) => {
  if (!dateString) return { date: 'N/A', time: 'N/A' };
  
  const date = new Date(dateString);
  const dateOptions = { weekday: 'short', month: 'short', day: 'numeric' };
  const timeOptions = { hour: '2-digit', minute: '2-digit', hour12: true };
  
  return {
    date: date.toLocaleDateString('en-IN', dateOptions),
    time: date.toLocaleTimeString('en-IN', timeOptions),
  };
};

/**
 * Format fare for display
 * @param {number} fare - Fare amount
 * @returns {string} Formatted fare string
 */
const formatFare = (fare) => {
  if (fare === null || fare === undefined) return 'N/A';
  return `₹${fare.toLocaleString('en-IN')}`;
};

module.exports = {
  extractRideDisplayData,
  validateRideDisplayData,
  formatDateTime,
  formatFare,
};
