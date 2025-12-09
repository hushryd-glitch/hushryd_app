/**
 * User Role Utilities
 * 
 * Helper functions for determining user roles.
 * Requirements: 3.3
 */

/**
 * Determine user role based on profile data
 * @param {Object|null|undefined} user - User profile object
 * @returns {'driver' | 'passenger'} User role
 */
const getUserRole = (user) => {
  if (user?.isDriver || user?.role === 'driver') {
    return 'driver';
  }
  return 'passenger';
};

/**
 * Check if user is a driver
 * @param {Object|null|undefined} user - User profile object
 * @returns {boolean} True if user is a driver
 */
const isDriver = (user) => {
  return getUserRole(user) === 'driver';
};

/**
 * Check if user is a passenger
 * @param {Object|null|undefined} user - User profile object
 * @returns {boolean} True if user is a passenger
 */
const isPassenger = (user) => {
  return getUserRole(user) === 'passenger';
};

module.exports = {
  getUserRole,
  isDriver,
  isPassenger,
};
