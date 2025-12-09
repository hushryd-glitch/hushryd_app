/**
 * Trip Generator for Demo Mode
 * 
 * Generates realistic mock trips with valid required fields.
 * Uses Indian cities for source/destination with realistic distances and durations.
 * Requirements: 2.1, 2.2, 4.2
 */

import {
  IndianCities,
  IndianFirstNames,
  IndianLastNames,
  IndianVehicles,
  VehicleTypes,
  VehicleColors,
} from './indianData';

// Counter for generating unique trip IDs
let tripIdCounter = 1;

/**
 * Generate a unique trip ID
 * @returns {string} Unique trip ID in format HR-YYYY-NNNNNN
 */
export const generateTripId = () => {
  const year = new Date().getFullYear();
  const id = String(tripIdCounter++).padStart(6, '0');
  return `HR-${year}-${id}`;
};

/**
 * Reset trip ID counter (useful for testing)
 */
export const resetTripIdCounter = () => {
  tripIdCounter = 1;
};

/**
 * Get a random element from an array
 * @param {Array} array - Array to pick from
 * @returns {*} Random element
 */
const getRandomElement = (array) => {
  return array[Math.floor(Math.random() * array.length)];
};

/**
 * Get a random integer between min and max (inclusive)
 * @param {number} min - Minimum value
 * @param {number} max - Maximum value
 * @returns {number} Random integer
 */
const getRandomInt = (min, max) => {
  return Math.floor(Math.random() * (max - min + 1)) + min;
};

/**
 * Calculate distance between two coordinates using Haversine formula
 * @param {Object} coord1 - First coordinate {lat, lng}
 * @param {Object} coord2 - Second coordinate {lat, lng}
 * @returns {number} Distance in kilometers
 */
export const calculateDistance = (coord1, coord2) => {
  const R = 6371; // Earth's radius in km
  const dLat = ((coord2.lat - coord1.lat) * Math.PI) / 180;
  const dLng = ((coord2.lng - coord1.lng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((coord1.lat * Math.PI) / 180) *
      Math.cos((coord2.lat * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
};


/**
 * Estimate travel duration based on distance
 * Assumes average speed of 50 km/h for intercity travel
 * @param {number} distanceKm - Distance in kilometers
 * @returns {number} Duration in minutes
 */
export const estimateDuration = (distanceKm) => {
  const avgSpeedKmh = 50;
  return Math.round((distanceKm / avgSpeedKmh) * 60);
};

/**
 * Generate a random driver for a trip
 * @returns {Object} Driver object with name, rating, totalTrips, verified
 */
export const generateDriver = () => {
  const firstName = getRandomElement(IndianFirstNames);
  const lastName = getRandomElement(IndianLastNames);
  
  return {
    _id: `demo-driver-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    name: `${firstName} ${lastName}`,
    firstName,
    lastName,
    rating: parseFloat((3.5 + Math.random() * 1.5).toFixed(1)), // 3.5 to 5.0
    totalTrips: getRandomInt(10, 500),
    verified: true,
  };
};

/**
 * Generate a random vehicle
 * @returns {Object} Vehicle object with type, make, model, color, plateNumber, seats
 */
export const generateVehicle = () => {
  const vehicleEntry = getRandomElement(IndianVehicles);
  const make = vehicleEntry.make;
  const model = getRandomElement(vehicleEntry.models);
  const type = getRandomElement(VehicleTypes);
  const color = getRandomElement(VehicleColors);
  
  // Generate Indian license plate
  const stateCode = getRandomElement(['MH', 'DL', 'KA', 'TN', 'GJ', 'RJ', 'UP', 'WB']);
  const districtCode = String(getRandomInt(1, 99)).padStart(2, '0');
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const letterPart = letters[getRandomInt(0, letters.length - 1)] + letters[getRandomInt(0, letters.length - 1)];
  const numberPart = String(getRandomInt(1000, 9999));
  const plateNumber = `${stateCode}${districtCode}${letterPart}${numberPart}`;
  
  // Seats based on vehicle type
  const seatsByType = {
    sedan: 4,
    hatchback: 4,
    suv: 6,
    muv: 7,
  };
  
  return {
    type,
    make,
    model,
    year: getRandomInt(2018, 2024),
    color,
    plateNumber,
    seats: seatsByType[type] || 4,
  };
};

/**
 * Generate a scheduled date in the future
 * @param {number} daysAhead - Maximum days ahead (default 7)
 * @returns {string} ISO date string
 */
export const generateScheduledDate = (daysAhead = 7) => {
  const now = new Date();
  const futureDate = new Date(now);
  futureDate.setDate(now.getDate() + getRandomInt(1, daysAhead));
  futureDate.setHours(getRandomInt(5, 22), getRandomInt(0, 59), 0, 0);
  return futureDate.toISOString();
};

/**
 * Calculate fare per seat based on distance
 * Base rate: ₹2 per km, minimum ₹100
 * @param {number} distanceKm - Distance in kilometers
 * @returns {number} Fare per seat in rupees
 */
export const calculateFarePerSeat = (distanceKm) => {
  const baseRate = 2; // ₹2 per km
  const minFare = 100;
  const calculatedFare = Math.round(distanceKm * baseRate);
  return Math.max(calculatedFare, minFare);
};


/**
 * Generate a single mock trip
 * @param {Object} options - Optional overrides
 * @param {Object} options.source - Source city override
 * @param {Object} options.destination - Destination city override
 * @param {string} options.driverId - Driver ID override
 * @returns {Object} Complete trip object
 */
export const generateTrip = (options = {}) => {
  // Select source and destination cities (ensure they're different)
  let sourceCity = options.source || getRandomElement(IndianCities);
  let destCity = options.destination;
  
  if (!destCity) {
    do {
      destCity = getRandomElement(IndianCities);
    } while (destCity.name === sourceCity.name);
  }
  
  const distance = calculateDistance(
    { lat: sourceCity.lat, lng: sourceCity.lng },
    { lat: destCity.lat, lng: destCity.lng }
  );
  
  const duration = estimateDuration(distance);
  const farePerSeat = calculateFarePerSeat(distance);
  const driver = generateDriver();
  const vehicle = generateVehicle();
  const scheduledAt = generateScheduledDate();
  const availableSeats = getRandomInt(1, vehicle.seats);
  
  return {
    tripId: generateTripId(),
    _id: `trip-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    source: {
      address: `${sourceCity.name}, ${sourceCity.state}`,
      city: sourceCity.name,
      state: sourceCity.state,
      coordinates: {
        lat: sourceCity.lat,
        lng: sourceCity.lng,
      },
    },
    destination: {
      address: `${destCity.name}, ${destCity.state}`,
      city: destCity.name,
      state: destCity.state,
      coordinates: {
        lat: destCity.lat,
        lng: destCity.lng,
      },
    },
    scheduledAt,
    distance,
    duration,
    availableSeats,
    totalSeats: vehicle.seats,
    farePerSeat,
    driver: {
      _id: options.driverId || driver._id,
      name: driver.name,
      firstName: driver.firstName,
      lastName: driver.lastName,
      rating: driver.rating,
      totalTrips: driver.totalTrips,
      verified: driver.verified,
    },
    driverId: options.driverId || driver._id,
    vehicle,
    status: 'scheduled',
    instantBooking: Math.random() > 0.3, // 70% instant booking
    ladiesOnly: Math.random() > 0.9, // 10% ladies only
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
};

/**
 * Generate multiple mock trips
 * @param {number} count - Number of trips to generate
 * @param {Object} filters - Optional filters
 * @param {string} filters.sourceCity - Filter by source city name
 * @param {string} filters.destCity - Filter by destination city name
 * @returns {Array} Array of trip objects
 */
export const generateTrips = (count = 5, filters = {}) => {
  const trips = [];
  
  for (let i = 0; i < count; i++) {
    const options = {};
    
    if (filters.sourceCity) {
      const city = IndianCities.find((c) => c.name === filters.sourceCity);
      if (city) options.source = city;
    }
    
    if (filters.destCity) {
      const city = IndianCities.find((c) => c.name === filters.destCity);
      if (city) options.destination = city;
    }
    
    trips.push(generateTrip(options));
  }
  
  // Sort by scheduled date
  trips.sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt));
  
  return trips;
};

/**
 * Generate trip details with additional information
 * @param {string} tripId - Trip ID to generate details for
 * @param {Object} existingTrip - Existing trip data to enhance
 * @returns {Object} Trip with full details
 */
export const generateTripDetails = (tripId, existingTrip = null) => {
  const trip = existingTrip || generateTrip();
  
  return {
    ...trip,
    tripId: tripId || trip.tripId,
    // Add route preview data
    route: {
      polyline: null, // Would be actual polyline in production
      waypoints: [
        trip.source.coordinates,
        trip.destination.coordinates,
      ],
    },
    // Add amenities
    amenities: {
      ac: Math.random() > 0.2,
      music: Math.random() > 0.3,
      luggage: Math.random() > 0.4,
      pets: Math.random() > 0.8,
    },
    // Add rules
    rules: {
      smoking: false,
      food: Math.random() > 0.5,
      maxLuggage: getRandomInt(1, 3),
    },
  };
};

export default {
  generateTripId,
  resetTripIdCounter,
  calculateDistance,
  estimateDuration,
  generateDriver,
  generateVehicle,
  generateScheduledDate,
  calculateFarePerSeat,
  generateTrip,
  generateTrips,
  generateTripDetails,
};
