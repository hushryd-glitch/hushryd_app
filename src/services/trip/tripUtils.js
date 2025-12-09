/**
 * Trip Utility Functions
 * 
 * Pure functions for trip categorization and filtering.
 * Requirements: 5.3
 */

/**
 * Trip status categories for filtering
 */
const TRIP_STATUS_CATEGORIES = {
  UPCOMING: 'upcoming',
  ONGOING: 'ongoing',
  COMPLETED: 'completed',
};

/**
 * Map trip status to category
 * @param {string} status - Trip status from API
 * @returns {string} Category name
 */
const getTripCategory = (status) => {
  switch (status) {
    case 'scheduled':
    case 'pending':
      return TRIP_STATUS_CATEGORIES.UPCOMING;
    case 'in_progress':
    case 'started':
      return TRIP_STATUS_CATEGORIES.ONGOING;
    case 'completed':
    case 'cancelled':
      return TRIP_STATUS_CATEGORIES.COMPLETED;
    default:
      return TRIP_STATUS_CATEGORIES.UPCOMING;
  }
};

/**
 * Filter trips by category
 * @param {Array} trips - Array of trips
 * @param {string} category - Category to filter by
 * @returns {Array} Filtered trips
 */
const filterTripsByCategory = (trips, category) => {
  if (!trips || !Array.isArray(trips)) return [];
  return trips.filter(trip => getTripCategory(trip.status) === category);
};

module.exports = {
  TRIP_STATUS_CATEGORIES,
  getTripCategory,
  filterTripsByCategory,
};
