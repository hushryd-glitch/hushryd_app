/**
 * Trip Service for HushRyd Mobile App
 * 
 * Provides trip creation and management functionality for drivers.
 * Requirements: 5.1, 5.2
 */

import { get, post, put, del } from '../api';

/**
 * @typedef {Object} Location
 * @property {string} address - Full address string
 * @property {Object} [coordinates] - Lat/lng coordinates
 * @property {number} [coordinates.lat] - Latitude
 * @property {number} [coordinates.lng] - Longitude
 * @property {string} [placeId] - Google Place ID
 */

/**
 * @typedef {Object} TripData
 * @property {Location} source - Pickup location
 * @property {Location} destination - Drop location
 * @property {Array} [stopovers] - Optional stopovers
 * @property {string} scheduledAt - ISO date string for departure
 * @property {number} availableSeats - Number of seats available
 * @property {number} farePerSeat - Fare per seat in INR
 * @property {string} [vehicleId] - Vehicle ID (optional)
 * @property {boolean} [instantBooking] - Allow instant booking
 * @property {boolean} [ladiesOnly] - Ladies only ride
 * @property {string} [description] - Ride description
 * @property {Object} [route] - Route data from maps
 */

/**
 * @typedef {Object} Trip
 * @property {string} _id - MongoDB ID
 * @property {string} tripId - Human-readable trip ID
 * @property {Location} source
 * @property {Location} destination
 * @property {string} scheduledAt
 * @property {number} availableSeats
 * @property {number} farePerSeat
 * @property {string} status
 */

/**
 * Create a new trip
 * @param {TripData} tripData - Trip details
 * @returns {Promise<{success: boolean, trip?: Trip, otp?: string, error?: string}>}
 */
export const createTrip = async (tripData) => {
  const response = await post('/trips', tripData);
  return response;
};

/**
 * Get driver's trips with optional filters
 * @param {Object} options - Query options
 * @param {number} [options.page] - Page number
 * @param {number} [options.limit] - Items per page
 * @param {string} [options.status] - Filter by status
 * @returns {Promise<{success: boolean, trips?: Trip[], pagination?: Object, error?: string}>}
 */
export const getDriverTrips = async (options = {}) => {
  const params = {};
  if (options.page) params.page = options.page;
  if (options.limit) params.limit = options.limit;
  if (options.status) params.status = options.status;
  
  const response = await get('/api/driver/trips', params);
  
  if (!response.success) {
    return response;
  }
  
  return {
    success: true,
    trips: response.data?.trips || [],
    scheduled: response.data?.scheduled || [],
    inProgress: response.data?.inProgress || [],
    completed: response.data?.completed || [],
    total: response.data?.total || 0,
  };
};

/**
 * Get trip details by ID
 * @param {string} tripId - Trip ID (MongoDB ObjectId or human-readable)
 * @returns {Promise<{success: boolean, trip?: Trip, error?: string}>}
 */
export const getTripById = async (tripId) => {
  const response = await get(`/api/trips/${tripId}`);
  
  if (!response.success) {
    return response;
  }
  
  // Transform response to include bookings if available
  const trip = response.data?.trip || response.trip;
  
  return {
    success: true,
    trip,
  };
};

/**
 * Get bookings for a specific trip (for drivers)
 * @param {string} tripId - Trip ID
 * @returns {Promise<{success: boolean, bookings?: Array, error?: string}>}
 */
export const getTripBookings = async (tripId) => {
  const response = await get(`/api/trips/${tripId}/bookings`);
  
  if (!response.success) {
    return response;
  }
  
  return {
    success: true,
    bookings: response.data?.bookings || [],
    total: response.data?.total || 0,
  };
};

/**
 * Start a trip with OTP verification
 * @param {string} tripId - Trip ID
 * @param {string} otp - OTP from passenger
 * @returns {Promise<{success: boolean, trip?: Trip, message?: string, error?: string}>}
 */
export const startTrip = async (tripId, otp) => {
  const response = await put(`/trips/${tripId}/start`, { otp });
  return response;
};

/**
 * Complete a trip
 * @param {string} tripId - Trip ID
 * @returns {Promise<{success: boolean, trip?: Trip, message?: string, error?: string}>}
 */
export const completeTrip = async (tripId) => {
  const response = await put(`/trips/${tripId}/complete`);
  return response;
};

/**
 * Cancel a trip
 * @param {string} tripId - Trip ID
 * @param {string} [reason] - Cancellation reason
 * @returns {Promise<{success: boolean, trip?: Trip, message?: string, error?: string}>}
 */
export const cancelTrip = async (tripId, reason) => {
  const response = await del(`/trips/${tripId}`, { data: { reason } });
  return response;
};

/**
 * Get driver's vehicles
 * @returns {Promise<{success: boolean, vehicles?: Array, error?: string}>}
 */
export const getDriverVehicles = async () => {
  const response = await get('/driver/vehicles');
  return response;
};

/**
 * Get driver status
 * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
 */
export const getDriverStatus = async () => {
  const response = await get('/driver/status');
  return response;
};

/**
 * Calculate route distance using Haversine formula
 * This is a fallback when Google Maps API is not available
 * @param {Object} source - Source coordinates {lat, lng}
 * @param {Object} destination - Destination coordinates {lat, lng}
 * @returns {number} Distance in kilometers
 */
export const calculateHaversineDistance = (source, destination) => {
  // Check for null/undefined, not falsy (0 is a valid coordinate)
  if (source?.lat == null || source?.lng == null || 
      destination?.lat == null || destination?.lng == null) {
    return 0;
  }
  
  const R = 6371; // Earth's radius in km
  const dLat = toRad(destination.lat - source.lat);
  const dLng = toRad(destination.lng - source.lng);
  
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(source.lat)) * Math.cos(toRad(destination.lat)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  
  return Math.round(distance * 10) / 10; // Round to 1 decimal
};

/**
 * Convert degrees to radians
 * @param {number} deg - Degrees
 * @returns {number} Radians
 */
const toRad = (deg) => deg * (Math.PI / 180);

/**
 * Estimate road distance from straight-line distance
 * Road distance is typically 1.2-1.4x the straight-line distance
 * @param {number} straightLineDistance - Straight-line distance in km
 * @returns {number} Estimated road distance in km
 */
export const estimateRoadDistance = (straightLineDistance) => {
  const ROAD_FACTOR = 1.3; // Average road factor
  return Math.round(straightLineDistance * ROAD_FACTOR * 10) / 10;
};

/**
 * Estimate trip duration based on distance
 * Assumes average speed of 50 km/h for intercity travel
 * @param {number} distanceKm - Distance in kilometers
 * @returns {number} Estimated duration in minutes
 */
export const estimateDuration = (distanceKm) => {
  const AVG_SPEED_KMH = 50;
  return Math.round((distanceKm / AVG_SPEED_KMH) * 60);
};

export default {
  createTrip,
  getDriverTrips,
  getTripById,
  getTripBookings,
  startTrip,
  completeTrip,
  cancelTrip,
  getDriverVehicles,
  getDriverStatus,
  calculateHaversineDistance,
  estimateRoadDistance,
  estimateDuration,
};
