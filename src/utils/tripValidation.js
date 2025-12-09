/**
 * Trip Validation Utilities for HushRyd Mobile App
 * 
 * Provides validation functions for trip creation form.
 * Requirements: 6.2
 */

/**
 * Validation result object
 * @typedef {Object} ValidationResult
 * @property {boolean} isValid - Whether the form is valid
 * @property {Object} errors - Object containing field-specific error messages
 */

/**
 * Validate a location object (source or destination)
 * @param {Object} location - Location object with address, city, coordinates
 * @returns {string|null} Error message or null if valid
 */
const validateLocation = (location) => {
  if (!location) {
    return 'Location is required';
  }
  
  // Check for address or city
  const hasAddress = location.address && location.address.trim().length > 0;
  const hasCity = location.city && location.city.trim().length > 0;
  
  if (!hasAddress && !hasCity) {
    return 'Please enter a valid location';
  }
  
  return null;
};

/**
 * Validate trip date
 * @param {string|Date} date - Trip date
 * @returns {string|null} Error message or null if valid
 */
const validateDate = (date) => {
  if (!date) {
    return 'Date is required';
  }
  
  const tripDate = new Date(date);
  
  // Check if valid date
  if (isNaN(tripDate.getTime())) {
    return 'Please enter a valid date';
  }
  
  // Check if date is not in the past (allow today)
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const tripDateOnly = new Date(tripDate);
  tripDateOnly.setHours(0, 0, 0, 0);
  
  if (tripDateOnly < today) {
    return 'Date cannot be in the past';
  }
  
  return null;
};

/**
 * Validate trip time
 * @param {string} time - Trip time in HH:MM format or Date object
 * @param {string|Date} date - Trip date for combined validation
 * @returns {string|null} Error message or null if valid
 */
const validateTime = (time, date) => {
  if (!time) {
    return 'Time is required';
  }
  
  // Handle time as string (HH:MM format)
  if (typeof time === 'string') {
    const timeRegex = /^([01]?[0-9]|2[0-3]):([0-5][0-9])$/;
    if (!timeRegex.test(time)) {
      return 'Please enter a valid time';
    }
  }
  
  // If date is today, check if time is not in the past
  if (date) {
    const tripDate = new Date(date);
    const today = new Date();
    
    // Only check time if date is today
    if (
      tripDate.getFullYear() === today.getFullYear() &&
      tripDate.getMonth() === today.getMonth() &&
      tripDate.getDate() === today.getDate()
    ) {
      let tripHours, tripMinutes;
      
      if (typeof time === 'string') {
        const [hours, minutes] = time.split(':').map(Number);
        tripHours = hours;
        tripMinutes = minutes;
      } else if (time instanceof Date) {
        tripHours = time.getHours();
        tripMinutes = time.getMinutes();
      }
      
      const currentHours = today.getHours();
      const currentMinutes = today.getMinutes();
      
      if (
        tripHours < currentHours ||
        (tripHours === currentHours && tripMinutes < currentMinutes)
      ) {
        return 'Time cannot be in the past';
      }
    }
  }
  
  return null;
};

/**
 * Validate number of seats
 * @param {number|string} seats - Number of available seats
 * @returns {string|null} Error message or null if valid
 */
const validateSeats = (seats) => {
  if (seats === null || seats === undefined || seats === '') {
    return 'Number of seats is required';
  }
  
  const seatCount = Number(seats);
  
  if (isNaN(seatCount)) {
    return 'Please enter a valid number';
  }
  
  if (!Number.isInteger(seatCount)) {
    return 'Seats must be a whole number';
  }
  
  if (seatCount < 1) {
    return 'At least 1 seat is required';
  }
  
  if (seatCount > 8) {
    return 'Maximum 8 seats allowed';
  }
  
  return null;
};

/**
 * Validate fare per seat
 * @param {number|string} fare - Fare amount per seat
 * @returns {string|null} Error message or null if valid
 */
const validateFare = (fare) => {
  if (fare === null || fare === undefined || fare === '') {
    return 'Fare is required';
  }
  
  const fareAmount = Number(fare);
  
  if (isNaN(fareAmount)) {
    return 'Please enter a valid fare amount';
  }
  
  if (fareAmount < 0) {
    return 'Fare cannot be negative';
  }
  
  if (fareAmount < 50) {
    return 'Minimum fare is ₹50';
  }
  
  if (fareAmount > 50000) {
    return 'Maximum fare is ₹50,000';
  }
  
  return null;
};

/**
 * Validate entire trip creation form
 * 
 * @param {Object} formData - Trip form data
 * @param {Object} formData.source - Source location
 * @param {Object} formData.destination - Destination location
 * @param {string|Date} formData.date - Trip date
 * @param {string} formData.time - Trip time
 * @param {number|string} formData.seats - Available seats
 * @param {number|string} formData.fare - Fare per seat
 * @returns {ValidationResult} Validation result with isValid flag and errors object
 */
const validateTripForm = (formData) => {
  const errors = {};
  
  // Validate source
  const sourceError = validateLocation(formData?.source);
  if (sourceError) {
    errors.source = sourceError;
  }
  
  // Validate destination
  const destinationError = validateLocation(formData?.destination);
  if (destinationError) {
    errors.destination = destinationError;
  }
  
  // Check source and destination are different
  if (
    formData?.source &&
    formData?.destination &&
    !sourceError &&
    !destinationError
  ) {
    const sourceStr = (formData.source.address || formData.source.city || '').toLowerCase().trim();
    const destStr = (formData.destination.address || formData.destination.city || '').toLowerCase().trim();
    
    if (sourceStr === destStr && sourceStr.length > 0) {
      errors.destination = 'Destination must be different from source';
    }
  }
  
  // Validate date
  const dateError = validateDate(formData?.date);
  if (dateError) {
    errors.date = dateError;
  }
  
  // Validate time
  const timeError = validateTime(formData?.time, formData?.date);
  if (timeError) {
    errors.time = timeError;
  }
  
  // Validate seats
  const seatsError = validateSeats(formData?.seats);
  if (seatsError) {
    errors.seats = seatsError;
  }
  
  // Validate fare
  const fareError = validateFare(formData?.fare);
  if (fareError) {
    errors.fare = fareError;
  }
  
  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};

/**
 * Get first error message from validation result
 * @param {ValidationResult} validationResult - Result from validateTripForm
 * @returns {string|null} First error message or null if valid
 */
const getFirstError = (validationResult) => {
  if (validationResult.isValid) {
    return null;
  }
  
  const fieldOrder = ['source', 'destination', 'date', 'time', 'seats', 'fare'];
  
  for (const field of fieldOrder) {
    if (validationResult.errors[field]) {
      return validationResult.errors[field];
    }
  }
  
  // Return first error if not in fieldOrder
  const errorKeys = Object.keys(validationResult.errors);
  return errorKeys.length > 0 ? validationResult.errors[errorKeys[0]] : null;
};

module.exports = {
  validateTripForm,
  validateLocation,
  validateDate,
  validateTime,
  validateSeats,
  validateFare,
  getFirstError,
};
