/**
 * Mock Search Handlers for Demo Mode
 * 
 * Handles ride search and trip details retrieval in demo mode.
 * Returns realistic mock trips with filters applied.
 * Requirements: 2.1, 2.2
 */

import demoStateManager from '../demoStateManager';
import { generateTrips, generateTripDetails } from '../mockData/tripGenerator';
import { IndianCities } from '../mockData/indianData';
import { mockSuccess, mockError, registerGetHandler } from '../mockApiInterceptor';

// Cache for generated trips to maintain consistency
let tripCache = [];
let lastCacheTime = 0;
const CACHE_DURATION_MS = 5 * 60 * 1000; // 5 minutes

/**
 * Initialize trip cache with seed data
 * @param {number} count - Number of trips to generate
 */
export const initializeTripCache = (count = 10) => {
  tripCache = generateTrips(count);
  lastCacheTime = Date.now();
  
  // Add trips to state manager for referential integrity
  tripCache.forEach((trip) => {
    demoStateManager.addTrip(trip);
    if (trip.driver) {
      demoStateManager.addDriver({
        _id: trip.driver._id,
        ...trip.driver,
      });
    }
  });
};

/**
 * Get or refresh trip cache
 * @returns {Array} Cached trips
 */
const getTripCache = () => {
  if (tripCache.length === 0 || Date.now() - lastCacheTime > CACHE_DURATION_MS) {
    initializeTripCache(10);
  }
  return tripCache;
};

/**
 * Filter trips based on search criteria
 * @param {Array} trips - Trips to filter
 * @param {Object} filters - Search filters
 * @returns {Array} Filtered trips
 */
const filterTrips = (trips, filters) => {
  let filtered = [...trips];
  
  // Filter by source city (support multiple param names)
  if (filters.source || filters.sourceCity || filters.from) {
    const sourceQuery = (filters.source || filters.sourceCity || filters.from).toLowerCase();
    filtered = filtered.filter((trip) =>
      trip.source.city.toLowerCase().includes(sourceQuery) ||
      trip.source.address.toLowerCase().includes(sourceQuery)
    );
  }
  
  // Filter by destination city (support multiple param names)
  if (filters.destination || filters.destCity || filters.to) {
    const destQuery = (filters.destination || filters.destCity || filters.to).toLowerCase();
    filtered = filtered.filter((trip) =>
      trip.destination.city.toLowerCase().includes(destQuery) ||
      trip.destination.address.toLowerCase().includes(destQuery)
    );
  }

  
  // Filter by date
  if (filters.date) {
    const searchDate = new Date(filters.date);
    filtered = filtered.filter((trip) => {
      const tripDate = new Date(trip.scheduledAt);
      return tripDate.toDateString() === searchDate.toDateString();
    });
  }
  
  // Filter by minimum available seats
  if (filters.seats || filters.minSeats) {
    const minSeats = parseInt(filters.seats || filters.minSeats, 10);
    filtered = filtered.filter((trip) => trip.availableSeats >= minSeats);
  }
  
  // Filter by max fare
  if (filters.maxFare) {
    const maxFare = parseInt(filters.maxFare, 10);
    filtered = filtered.filter((trip) => trip.farePerSeat <= maxFare);
  }
  
  // Filter by instant booking
  if (filters.instantBooking === true || filters.instantBooking === 'true') {
    filtered = filtered.filter((trip) => trip.instantBooking === true);
  }
  
  // Filter by ladies only
  if (filters.ladiesOnly === true || filters.ladiesOnly === 'true') {
    filtered = filtered.filter((trip) => trip.ladiesOnly === true);
  }
  
  // Filter by minimum rating
  if (filters.minRating) {
    const minRating = parseFloat(filters.minRating);
    filtered = filtered.filter((trip) => trip.driver.rating >= minRating);
  }
  
  return filtered;
};

/**
 * Handle ride search
 * Returns filtered list of mock trips
 * @param {string} url - Request URL
 * @param {Object} params - Search parameters
 * @returns {Object} Mock response with trips
 */
export const handleRideSearch = async (url, params) => {
  // Get cached trips
  let trips = getTripCache();
  
  // If no trips match source/dest, generate specific ones
  const sourceParam = params.source || params.from;
  const destParam = params.destination || params.to;
  
  if (sourceParam || destParam) {
    const sourceCity = sourceParam ? 
      IndianCities.find((c) => c.name.toLowerCase().includes(sourceParam.toLowerCase())) : null;
    const destCity = destParam ?
      IndianCities.find((c) => c.name.toLowerCase().includes(destParam.toLowerCase())) : null;
    
    // Generate additional trips for the specific route if needed
    if (sourceCity || destCity) {
      const additionalTrips = generateTrips(5, {
        sourceCity: sourceCity?.name,
        destCity: destCity?.name,
      });
      
      // Add to cache and state
      additionalTrips.forEach((trip) => {
        if (!tripCache.find((t) => t.tripId === trip.tripId)) {
          tripCache.push(trip);
          demoStateManager.addTrip(trip);
          if (trip.driver) {
            demoStateManager.addDriver({
              _id: trip.driver._id,
              ...trip.driver,
            });
          }
        }
      });
      
      trips = tripCache;
    }
  }
  
  // If still no trips, generate some default ones
  if (trips.length === 0) {
    initializeTripCache(10);
    trips = tripCache;
  }
  
  // Apply filters
  const filteredTrips = filterTrips(trips, params);
  
  // Sort by scheduled date
  filteredTrips.sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt));
  
  // Pagination
  const page = parseInt(params.page, 10) || 1;
  const limit = parseInt(params.limit, 10) || 20;
  const offset = (page - 1) * limit;
  const paginatedTrips = filteredTrips.slice(offset, offset + limit);
  const totalPages = Math.ceil(filteredTrips.length / limit);
  
  return mockSuccess({
    trips: paginatedTrips,
    total: filteredTrips.length,
    pagination: {
      page,
      limit,
      total: filteredTrips.length,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
    hasMore: offset + limit < filteredTrips.length,
  });
};

/**
 * Handle get trip details
 * Returns full trip details for a specific trip
 * @param {string} url - Request URL
 * @param {Object} params - Query params
 * @param {Array|string} match - URL match result
 * @returns {Object} Mock response with trip details
 */
export const handleGetTripDetails = async (url, params, match) => {
  // Extract trip ID from URL
  let tripId;
  if (Array.isArray(match) && match[1]) {
    tripId = match[1];
  } else {
    // Try to extract from URL path
    const urlParts = url.split('/');
    tripId = urlParts[urlParts.length - 1];
  }
  
  if (!tripId) {
    return mockError('Trip ID is required', 'MISSING_TRIP_ID');
  }
  
  // Check state manager first
  let trip = demoStateManager.getTrip(tripId);
  
  // If not found, check cache
  if (!trip) {
    trip = tripCache.find((t) => t.tripId === tripId || t._id === tripId);
  }
  
  // If still not found, generate one
  if (!trip) {
    trip = generateTripDetails(tripId);
    demoStateManager.addTrip(trip);
    if (trip.driver) {
      demoStateManager.addDriver({
        _id: trip.driver._id,
        ...trip.driver,
      });
    }
    tripCache.push(trip);
  }
  
  // Enhance with full details
  const tripDetails = generateTripDetails(tripId, trip);
  
  return mockSuccess({ trip: tripDetails });
};

/**
 * Register all search handlers with the interceptor
 */
export const registerSearchHandlers = () => {
  // Register with /api/ prefix to match actual API calls
  registerGetHandler('/api/search/rides', handleRideSearch);
  registerGetHandler('/api/trips/search', handleRideSearch);
  registerGetHandler(/^\/api\/search\/trips\/([^/]+)$/, handleGetTripDetails);
  registerGetHandler(/^\/api\/trips\/([^/]+)$/, handleGetTripDetails);
  
  // Also register without /api/ prefix for backward compatibility
  registerGetHandler('/search/rides', handleRideSearch);
  registerGetHandler('/trips/search', handleRideSearch);
  registerGetHandler(/^\/trips\/([^/]+)$/, handleGetTripDetails);
};

/**
 * Clear trip cache (for testing)
 */
export const clearTripCache = () => {
  tripCache = [];
  lastCacheTime = 0;
};

/**
 * Get current trip cache (for testing)
 * @returns {Array} Current trip cache
 */
export const getTripCacheForTesting = () => [...tripCache];

export default {
  handleRideSearch,
  handleGetTripDetails,
  registerSearchHandlers,
  initializeTripCache,
  clearTripCache,
  getTripCacheForTesting,
};
