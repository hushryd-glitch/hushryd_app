/**
 * Search Service for HushRyd Mobile App
 * 
 * Implements ride search and trip details retrieval.
 * Requirements: 3.2, 3.4
 */

import { get, formatSearchParams } from '../api';

/**
 * @typedef {Object} SearchParams
 * @property {string} [from] - Source location text
 * @property {string} [to] - Destination location text
 * @property {Object} [sourceCoords] - Source coordinates {lat, lng}
 * @property {Object} [destCoords] - Destination coordinates {lat, lng}
 * @property {string} [date] - Travel date (YYYY-MM-DD)
 * @property {number} [seats] - Number of seats required
 * @property {'sedan'|'suv'|'hatchback'|'premium'} [vehicleType] - Vehicle type filter
 * @property {number} [maxFare] - Maximum fare per seat
 * @property {number} [minRating] - Minimum driver rating
 * @property {'departure'|'fare'|'rating'} [sortBy] - Sort criteria
 * @property {'asc'|'desc'} [sortOrder] - Sort order
 * @property {number} [page] - Page number for pagination
 * @property {number} [limit] - Results per page
 */

/**
 * @typedef {Object} Ride
 * @property {string} id - Trip ID
 * @property {Object} driver - Driver information
 * @property {string} driver.name - Driver name
 * @property {string} [driver.photo] - Driver profile photo URL
 * @property {number} driver.rating - Driver rating
 * @property {number} driver.totalTrips - Total trips completed
 * @property {boolean} driver.verified - Verification status
 * @property {Object} vehicle - Vehicle information
 * @property {string} vehicle.type - Vehicle type
 * @property {string} vehicle.make - Vehicle make
 * @property {string} vehicle.model - Vehicle model
 * @property {string} vehicle.color - Vehicle color
 * @property {Object} source - Source location
 * @property {Object} destination - Destination location
 * @property {string} departureTime - Scheduled departure time
 * @property {number} availableSeats - Available seats
 * @property {number} farePerSeat - Fare per seat
 * @property {boolean} instantBooking - Instant booking available
 * @property {boolean} ladiesOnly - Ladies only trip
 */

/**
 * @typedef {Object} SearchResponse
 * @property {boolean} success - Request success status
 * @property {Ride[]} [rides] - Array of matching rides
 * @property {Object} [pagination] - Pagination info
 * @property {string} [error] - Error message if failed
 */

/**
 * @typedef {Object} TripDetailsResponse
 * @property {boolean} success - Request success status
 * @property {Object} [trip] - Trip details
 * @property {string} [error] - Error message if failed
 */

/**
 * Search for available rides
 * @param {SearchParams} params - Search parameters
 * @returns {Promise<SearchResponse>}
 * 
 * Requirements: 3.2
 */
export const searchRides = async (params = {}) => {
  // Format parameters for API request
  const formattedParams = formatSearchParams(params);
  
  const response = await get('/api/search/rides', formattedParams);
  
  if (!response.success) {
    return {
      success: false,
      error: response.error || 'Failed to search rides',
      code: response.code,
    };
  }
  
  // Transform API response to match mobile app data model
  const rides = (response.data?.trips || []).map(trip => ({
    id: trip._id || trip.tripId,
    tripId: trip.tripId,
    driver: {
      name: trip.driver?.name || 'Unknown',
      photo: trip.driver?.photo || null,
      rating: trip.driver?.rating || 0,
      totalTrips: trip.driver?.totalTrips || 0,
      verified: trip.driver?.verified || false,
    },
    vehicle: trip.vehicle ? {
      type: trip.vehicle.type,
      make: trip.vehicle.make,
      model: trip.vehicle.model,
      color: trip.vehicle.color,
    } : null,
    source: trip.source,
    destination: trip.destination,
    departureTime: trip.scheduledAt,
    availableSeats: trip.availableSeats || 0,
    farePerSeat: trip.farePerSeat || 0,
    fare: trip.fare,
    instantBooking: trip.instantBooking || false,
    ladiesOnly: trip.ladiesOnly || false,
    sourceDistance: trip.sourceDistance,
    destDistance: trip.destDistance,
  }));
  
  return {
    success: true,
    rides,
    pagination: response.data?.pagination || {
      page: 1,
      limit: 20,
      total: rides.length,
      totalPages: 1,
      hasNextPage: false,
      hasPrevPage: false,
    },
  };
};

/**
 * Get detailed information about a specific trip
 * @param {string} tripId - Trip ID (MongoDB ObjectId or HR-YYYY-NNNNNN format)
 * @returns {Promise<TripDetailsResponse>}
 * 
 * Requirements: 3.4
 */
export const getTripDetails = async (tripId) => {
  if (!tripId) {
    return {
      success: false,
      error: 'Trip ID is required',
      code: 'INVALID_TRIP_ID',
    };
  }
  
  const response = await get(`/api/search/trips/${tripId}`);
  
  if (!response.success) {
    return {
      success: false,
      error: response.error || 'Failed to get trip details',
      code: response.code,
    };
  }
  
  const trip = response.data?.trip;
  
  if (!trip) {
    return {
      success: false,
      error: 'Trip not found',
      code: 'TRIP_NOT_FOUND',
    };
  }
  
  // Transform API response to match mobile app data model
  return {
    success: true,
    trip: {
      id: trip._id || trip.tripId,
      tripId: trip.tripId,
      driver: {
        name: trip.driver?.name || 'Unknown',
        photo: trip.driver?.photo || null,
        selfie: trip.driver?.selfie || null,
        rating: trip.driver?.rating || 0,
        totalTrips: trip.driver?.totalTrips || 0,
        verified: trip.driver?.verified || false,
      },
      vehicle: trip.vehicle ? {
        type: trip.vehicle.type,
        make: trip.vehicle.make,
        model: trip.vehicle.model,
        color: trip.vehicle.color,
        seats: trip.vehicle.seats,
        year: trip.vehicle.year,
        photos: trip.vehicle.photos || [],
      } : null,
      source: trip.source,
      destination: trip.destination,
      route: trip.route,
      departureTime: trip.scheduledAt,
      status: trip.status,
      availableSeats: trip.availableSeats || 0,
      farePerSeat: trip.farePerSeat || 0,
      fare: trip.fare,
    },
  };
};

export default {
  searchRides,
  getTripDetails,
};
