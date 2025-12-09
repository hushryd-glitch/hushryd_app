/**
 * Demo State Manager for HushRyd Mobile App
 * 
 * Manages in-memory state for demo mode including bookings, trips, and users.
 * Maintains data consistency and referential integrity across demo entities.
 * Requirements: 4.4, 5.3
 */

// In-memory state stores
let bookings = new Map();
let trips = new Map();
let drivers = new Map();
let currentUser = null;

// Separate state for passenger and driver roles (Requirements: 5.3)
let passengerState = {
  bookings: new Map(),
  user: null,
};

let driverState = {
  trips: new Map(),
  earnings: 0,
  user: null,
};

// Saved state snapshots for role switching (Requirements: 5.3, 5.4)
let savedPassengerState = null;
let savedDriverState = null;

/**
 * Reset all demo state
 */
export const reset = () => {
  bookings = new Map();
  trips = new Map();
  drivers = new Map();
  currentUser = null;
  passengerState = { bookings: new Map(), user: null };
  driverState = { trips: new Map(), earnings: 0, user: null };
  savedPassengerState = null;
  savedDriverState = null;
};

/**
 * Save current role's state before switching
 * Requirements: 5.3, 5.4
 * @param {'passenger'|'driver'} role - Role whose state to save
 */
export const saveRoleState = (role) => {
  if (role === 'passenger') {
    savedPassengerState = {
      bookings: new Map(passengerState.bookings),
      user: passengerState.user ? { ...passengerState.user } : null,
    };
  } else if (role === 'driver') {
    savedDriverState = {
      trips: new Map(driverState.trips),
      earnings: driverState.earnings,
      user: driverState.user ? { ...driverState.user } : null,
    };
  }
};

/**
 * Restore a role's state after switching
 * Requirements: 5.3, 5.4
 * @param {'passenger'|'driver'} role - Role whose state to restore
 */
export const restoreRoleState = (role) => {
  if (role === 'passenger' && savedPassengerState) {
    passengerState = {
      bookings: new Map(savedPassengerState.bookings),
      user: savedPassengerState.user ? { ...savedPassengerState.user } : null,
    };
    if (savedPassengerState.user) {
      currentUser = { ...savedPassengerState.user };
    }
  } else if (role === 'driver' && savedDriverState) {
    driverState = {
      trips: new Map(savedDriverState.trips),
      earnings: savedDriverState.earnings,
      user: savedDriverState.user ? { ...savedDriverState.user } : null,
    };
    if (savedDriverState.user) {
      currentUser = { ...savedDriverState.user };
    }
  }
};

/**
 * Set user for a specific role
 * Requirements: 5.1, 5.2, 5.3
 * @param {'passenger'|'driver'} role - Role to set user for
 * @param {Object} user - User object
 */
export const setRoleUser = (role, user) => {
  if (role === 'passenger') {
    passengerState.user = user ? { ...user } : null;
  } else if (role === 'driver') {
    driverState.user = user ? { ...user } : null;
  }
  currentUser = user ? { ...user } : null;
};

/**
 * Get user for a specific role
 * Requirements: 5.1, 5.2
 * @param {'passenger'|'driver'} role - Role to get user for
 * @returns {Object|null} User object or null
 */
export const getRoleUser = (role) => {
  if (role === 'passenger') {
    return passengerState.user ? { ...passengerState.user } : null;
  } else if (role === 'driver') {
    return driverState.user ? { ...driverState.user } : null;
  }
  return null;
};

/**
 * Check if state exists for a role (has been initialized)
 * @param {'passenger'|'driver'} role - Role to check
 * @returns {boolean} Whether state exists
 */
export const hasRoleState = (role) => {
  if (role === 'passenger') {
    return savedPassengerState !== null || passengerState.user !== null;
  } else if (role === 'driver') {
    return savedDriverState !== null || driverState.user !== null;
  }
  return false;
};

// ============ Booking Operations ============

/**
 * Add a booking to the state
 * @param {Object} booking - Booking object with _id
 */
export const addBooking = (booking) => {
  if (!booking || !booking._id) {
    throw new Error('Booking must have an _id');
  }
  bookings.set(booking._id, { ...booking });
  
  // Also add to passenger state if it's the current user's booking
  if (currentUser && booking.passengerId === currentUser._id) {
    passengerState.bookings.set(booking._id, { ...booking });
  }
};

/**
 * Get a booking by ID
 * @param {string} bookingId - Booking ID
 * @returns {Object|null} Booking object or null
 */
export const getBooking = (bookingId) => {
  return bookings.get(bookingId) || null;
};


/**
 * Get all bookings
 * @returns {Array} Array of all bookings
 */
export const getAllBookings = () => {
  return Array.from(bookings.values());
};

/**
 * Get bookings for a specific passenger
 * @param {string} passengerId - Passenger ID
 * @returns {Array} Array of bookings for the passenger
 */
export const getBookingsByPassenger = (passengerId) => {
  return Array.from(bookings.values()).filter(
    (booking) => booking.passengerId === passengerId
  );
};

/**
 * Get bookings for a specific trip
 * @param {string} tripId - Trip ID
 * @returns {Array} Array of bookings for the trip
 */
export const getBookingsByTrip = (tripId) => {
  return Array.from(bookings.values()).filter(
    (booking) => booking.tripId === tripId
  );
};

/**
 * Update booking status
 * @param {string} bookingId - Booking ID
 * @param {string} status - New status
 * @returns {boolean} Success status
 */
export const updateBookingStatus = (bookingId, status) => {
  const booking = bookings.get(bookingId);
  if (!booking) {
    return false;
  }
  
  booking.status = status;
  booking.updatedAt = new Date().toISOString();
  bookings.set(bookingId, booking);
  
  // Update in passenger state if exists
  if (passengerState.bookings.has(bookingId)) {
    passengerState.bookings.set(bookingId, { ...booking });
  }
  
  return true;
};

/**
 * Update booking payment status
 * @param {string} bookingId - Booking ID
 * @param {string} paymentStatus - New payment status
 * @returns {boolean} Success status
 */
export const updateBookingPaymentStatus = (bookingId, paymentStatus) => {
  const booking = bookings.get(bookingId);
  if (!booking) {
    return false;
  }
  
  booking.paymentStatus = paymentStatus;
  booking.updatedAt = new Date().toISOString();
  bookings.set(bookingId, booking);
  
  // Update in passenger state if exists
  if (passengerState.bookings.has(bookingId)) {
    passengerState.bookings.set(bookingId, { ...booking });
  }
  
  return true;
};

/**
 * Delete a booking
 * @param {string} bookingId - Booking ID
 * @returns {boolean} Success status
 */
export const deleteBooking = (bookingId) => {
  const deleted = bookings.delete(bookingId);
  passengerState.bookings.delete(bookingId);
  return deleted;
};

// ============ Trip Operations ============

/**
 * Add a trip to the state
 * @param {Object} trip - Trip object with tripId
 */
export const addTrip = (trip) => {
  if (!trip || !trip.tripId) {
    throw new Error('Trip must have a tripId');
  }
  trips.set(trip.tripId, { ...trip });
  
  // Also add to driver state if it's the current driver's trip
  if (currentUser && trip.driverId === currentUser._id) {
    driverState.trips.set(trip.tripId, { ...trip });
  }
};

/**
 * Get a trip by ID
 * @param {string} tripId - Trip ID
 * @returns {Object|null} Trip object or null
 */
export const getTrip = (tripId) => {
  return trips.get(tripId) || null;
};

/**
 * Get all trips
 * @returns {Array} Array of all trips
 */
export const getAllTrips = () => {
  return Array.from(trips.values());
};

/**
 * Get trips for a specific driver
 * @param {string} driverId - Driver ID
 * @returns {Array} Array of trips for the driver
 */
export const getTripsByDriver = (driverId) => {
  return Array.from(trips.values()).filter(
    (trip) => trip.driverId === driverId
  );
};


/**
 * Update trip status
 * @param {string} tripId - Trip ID
 * @param {string} status - New status
 * @returns {boolean} Success status
 */
export const updateTripStatus = (tripId, status) => {
  const trip = trips.get(tripId);
  if (!trip) {
    return false;
  }
  
  trip.status = status;
  trip.updatedAt = new Date().toISOString();
  trips.set(tripId, trip);
  
  // Update in driver state if exists
  if (driverState.trips.has(tripId)) {
    driverState.trips.set(tripId, { ...trip });
  }
  
  return true;
};

/**
 * Update trip available seats
 * @param {string} tripId - Trip ID
 * @param {number} seats - New available seats count
 * @returns {boolean} Success status
 */
export const updateTripSeats = (tripId, seats) => {
  const trip = trips.get(tripId);
  if (!trip) {
    return false;
  }
  
  trip.availableSeats = seats;
  trip.updatedAt = new Date().toISOString();
  trips.set(tripId, trip);
  
  // Update in driver state if exists
  if (driverState.trips.has(tripId)) {
    driverState.trips.set(tripId, { ...trip });
  }
  
  return true;
};

/**
 * Delete a trip
 * @param {string} tripId - Trip ID
 * @returns {boolean} Success status
 */
export const deleteTrip = (tripId) => {
  const deleted = trips.delete(tripId);
  driverState.trips.delete(tripId);
  return deleted;
};

// ============ Driver Operations ============

/**
 * Add a driver to the state
 * @param {Object} driver - Driver object with _id
 */
export const addDriver = (driver) => {
  if (!driver || !driver._id) {
    throw new Error('Driver must have an _id');
  }
  drivers.set(driver._id, { ...driver });
};

/**
 * Get a driver by ID
 * @param {string} driverId - Driver ID
 * @returns {Object|null} Driver object or null
 */
export const getDriver = (driverId) => {
  return drivers.get(driverId) || null;
};

/**
 * Get all drivers
 * @returns {Array} Array of all drivers
 */
export const getAllDrivers = () => {
  return Array.from(drivers.values());
};

// ============ User Operations ============

/**
 * Set current demo user
 * @param {Object} user - User object
 */
export const setCurrentUser = (user) => {
  currentUser = user ? { ...user } : null;
};

/**
 * Get current demo user
 * @returns {Object|null} Current user or null
 */
export const getCurrentUser = () => {
  return currentUser ? { ...currentUser } : null;
};

/**
 * Clear current user (logout)
 */
export const clearCurrentUser = () => {
  currentUser = null;
};

// ============ Role-Specific State ============

/**
 * Get passenger-specific state
 * @returns {Object} Passenger state with bookings
 */
export const getPassengerState = () => {
  return {
    bookings: Array.from(passengerState.bookings.values()),
  };
};

/**
 * Get driver-specific state
 * @returns {Object} Driver state with trips and earnings
 */
export const getDriverState = () => {
  return {
    trips: Array.from(driverState.trips.values()),
    earnings: driverState.earnings,
  };
};

/**
 * Update driver earnings
 * @param {number} amount - Amount to add to earnings
 */
export const addDriverEarnings = (amount) => {
  driverState.earnings += amount;
};

/**
 * Reset driver earnings
 */
export const resetDriverEarnings = () => {
  driverState.earnings = 0;
};

// ============ Referential Integrity ============

/**
 * Check if a trip exists for a booking
 * @param {string} tripId - Trip ID to check
 * @returns {boolean} Whether trip exists
 */
export const tripExists = (tripId) => {
  return trips.has(tripId);
};

/**
 * Check if a driver exists for a trip
 * @param {string} driverId - Driver ID to check
 * @returns {boolean} Whether driver exists
 */
export const driverExists = (driverId) => {
  return drivers.has(driverId);
};

/**
 * Validate booking referential integrity
 * @param {Object} booking - Booking to validate
 * @returns {Object} Validation result with isValid and errors
 */
export const validateBookingIntegrity = (booking) => {
  const errors = [];
  
  if (!booking.tripId) {
    errors.push('Booking must have a tripId');
  } else if (!tripExists(booking.tripId)) {
    errors.push(`Trip ${booking.tripId} does not exist`);
  }
  
  return {
    isValid: errors.length === 0,
    errors,
  };
};

/**
 * Validate trip referential integrity
 * @param {Object} trip - Trip to validate
 * @returns {Object} Validation result with isValid and errors
 */
export const validateTripIntegrity = (trip) => {
  const errors = [];
  
  if (!trip.driverId) {
    errors.push('Trip must have a driverId');
  } else if (!driverExists(trip.driverId)) {
    errors.push(`Driver ${trip.driverId} does not exist`);
  }
  
  return {
    isValid: errors.length === 0,
    errors,
  };
};

/**
 * Get state statistics
 * @returns {Object} Statistics about current state
 */
export const getStats = () => {
  return {
    totalBookings: bookings.size,
    totalTrips: trips.size,
    totalDrivers: drivers.size,
    hasCurrentUser: currentUser !== null,
    passengerBookings: passengerState.bookings.size,
    driverTrips: driverState.trips.size,
    driverEarnings: driverState.earnings,
  };
};

export default {
  reset,
  // Role state management (Requirements: 5.3, 5.4)
  saveRoleState,
  restoreRoleState,
  setRoleUser,
  getRoleUser,
  hasRoleState,
  // Booking operations
  addBooking,
  getBooking,
  getAllBookings,
  getBookingsByPassenger,
  getBookingsByTrip,
  updateBookingStatus,
  updateBookingPaymentStatus,
  deleteBooking,
  // Trip operations
  addTrip,
  getTrip,
  getAllTrips,
  getTripsByDriver,
  updateTripStatus,
  updateTripSeats,
  deleteTrip,
  // Driver operations
  addDriver,
  getDriver,
  getAllDrivers,
  // User operations
  setCurrentUser,
  getCurrentUser,
  clearCurrentUser,
  // Role-specific state
  getPassengerState,
  getDriverState,
  addDriverEarnings,
  resetDriverEarnings,
  // Referential integrity
  tripExists,
  driverExists,
  validateBookingIntegrity,
  validateTripIntegrity,
  getStats,
};
