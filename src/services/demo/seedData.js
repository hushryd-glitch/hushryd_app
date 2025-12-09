/**
 * Seed Data Service for Demo Mode
 * 
 * Pre-populates demo state with initial trips, bookings, and driver data.
 * Provides realistic data for testing passenger and driver flows.
 * Requirements: 2.1, 2.5, 3.3
 */

import demoStateManager from './demoStateManager';
import { generateTrip, generateTrips, resetTripIdCounter } from './mockData/tripGenerator';
import { generateBooking, resetBookingIdCounter, BookingStatuses, PaymentStatuses } from './mockData/bookingGenerator';
import { generateUser, generateDriverProfile } from './mockData/userGenerator';
import { IndianCities } from './mockData/indianData';
import { getDemoRole, getDemoUserId, DEFAULT_USER_IDS } from './demoConfig';

// Track if data has been seeded
let isSeeded = false;

/**
 * Popular route pairs for realistic trip data
 */
const POPULAR_ROUTES = [
  { source: 'Mumbai', destination: 'Pune' },
  { source: 'Delhi', destination: 'Jaipur' },
  { source: 'Bangalore', destination: 'Chennai' },
  { source: 'Hyderabad', destination: 'Bangalore' },
  { source: 'Mumbai', destination: 'Nashik' },
  { source: 'Delhi', destination: 'Agra' },
  { source: 'Kolkata', destination: 'Bhubaneswar' },
  { source: 'Chennai', destination: 'Coimbatore' },
];

/**
 * Get city object by name
 * @param {string} cityName - City name
 * @returns {Object|null} City object or null
 */
const getCityByName = (cityName) => {
  return IndianCities.find(city => city.name === cityName) || null;
};

/**
 * Generate a scheduled date for seeded trips
 * @param {number} daysOffset - Days from today
 * @param {number} hour - Hour of day (0-23)
 * @returns {string} ISO date string
 */
const generateSeededDate = (daysOffset, hour) => {
  const date = new Date();
  date.setDate(date.getDate() + daysOffset);
  date.setHours(hour, 0, 0, 0);
  return date.toISOString();
};

/**
 * Seed trips for search results
 * Creates a variety of trips with different routes, times, and availability
 * Requirements: 2.1
 * 
 * @returns {Array} Array of seeded trips
 */
export const seedTripsForSearch = () => {
  const trips = [];
  
  // Create trips for popular routes
  POPULAR_ROUTES.forEach((route, index) => {
    const sourceCity = getCityByName(route.source);
    const destCity = getCityByName(route.destination);
    
    if (sourceCity && destCity) {
      // Create 2-3 trips per route with different times
      const tripsPerRoute = 2 + Math.floor(Math.random() * 2);
      
      for (let i = 0; i < tripsPerRoute; i++) {
        const daysOffset = 1 + Math.floor(Math.random() * 5);
        const hour = 6 + Math.floor(Math.random() * 14); // 6 AM to 8 PM
        
        const trip = generateTrip({
          source: sourceCity,
          destination: destCity,
        });
        
        // Override scheduled date for more realistic distribution
        trip.scheduledAt = generateSeededDate(daysOffset, hour);
        
        // Ensure some trips have full availability, some partial
        trip.availableSeats = 1 + Math.floor(Math.random() * trip.totalSeats);
        
        // Add driver to state manager
        const driverData = {
          _id: trip.driver._id,
          ...trip.driver,
          vehicle: trip.vehicle,
        };
        demoStateManager.addDriver(driverData);
        
        // Add trip to state manager
        demoStateManager.addTrip(trip);
        trips.push(trip);
      }
    }
  });
  
  // Add a few random trips for variety
  const randomTrips = generateTrips(5);
  randomTrips.forEach(trip => {
    const driverData = {
      _id: trip.driver._id,
      ...trip.driver,
      vehicle: trip.vehicle,
    };
    demoStateManager.addDriver(driverData);
    demoStateManager.addTrip(trip);
    trips.push(trip);
  });
  
  return trips;
};

/**
 * Seed bookings for passenger view
 * Creates bookings in various statuses for the demo passenger
 * Requirements: 2.5
 * 
 * @param {string} passengerId - Passenger ID
 * @returns {Array} Array of seeded bookings
 */
export const seedPassengerBookings = (passengerId) => {
  const bookings = [];
  const allTrips = demoStateManager.getAllTrips();
  
  if (allTrips.length === 0) {
    console.warn('No trips available for seeding bookings');
    return bookings;
  }
  
  // Get upcoming trips (future scheduled date)
  const upcomingTrips = allTrips.filter(t => 
    new Date(t.scheduledAt) > new Date() && t.availableSeats > 0
  );
  
  // Create 2 upcoming confirmed bookings
  for (let i = 0; i < Math.min(2, upcomingTrips.length); i++) {
    const trip = upcomingTrips[i];
    const upcomingBooking = generateBooking({
      tripId: trip.tripId,
      passengerId,
      seats: 1 + Math.floor(Math.random() * 2),
      farePerSeat: trip.farePerSeat,
      trip: trip,
      status: BookingStatuses.CONFIRMED,
      paymentStatus: PaymentStatuses.COMPLETED,
    });
    
    // Update trip available seats
    demoStateManager.updateTripSeats(
      trip.tripId, 
      Math.max(0, trip.availableSeats - upcomingBooking.seats)
    );
    
    demoStateManager.addBooking(upcomingBooking);
    bookings.push(upcomingBooking);
  }
  
  // Create a pending booking (awaiting payment)
  if (upcomingTrips.length > 2) {
    const pendingTrip = upcomingTrips[2];
    const pendingBooking = generateBooking({
      tripId: pendingTrip.tripId,
      passengerId,
      seats: 1,
      farePerSeat: pendingTrip.farePerSeat,
      trip: pendingTrip,
      status: BookingStatuses.PENDING,
      paymentStatus: PaymentStatuses.PENDING,
    });
    
    demoStateManager.addBooking(pendingBooking);
    bookings.push(pendingBooking);
  }
  
  // Create 2 completed bookings (past trips)
  for (let i = 0; i < 2; i++) {
    const pastTrip = allTrips[Math.floor(Math.random() * allTrips.length)];
    if (pastTrip) {
      const completedBooking = generateBooking({
        tripId: pastTrip.tripId,
        passengerId,
        seats: 1 + Math.floor(Math.random() * 2),
        farePerSeat: pastTrip.farePerSeat,
        trip: pastTrip,
        status: BookingStatuses.COMPLETED,
        paymentStatus: PaymentStatuses.COMPLETED,
      });
      
      // Set past date
      const pastDate = new Date();
      pastDate.setDate(pastDate.getDate() - (3 + i * 5));
      completedBooking.scheduledAt = pastDate.toISOString();
      completedBooking.completedAt = pastDate.toISOString();
      completedBooking.rating = 4 + Math.floor(Math.random() * 2);
      
      demoStateManager.addBooking(completedBooking);
      bookings.push(completedBooking);
    }
  }
  
  // Create a cancelled booking
  const cancelledTrip = allTrips[Math.floor(Math.random() * allTrips.length)];
  if (cancelledTrip) {
    const cancelledBooking = generateBooking({
      tripId: cancelledTrip.tripId,
      passengerId,
      seats: 1,
      farePerSeat: cancelledTrip.farePerSeat,
      trip: cancelledTrip,
      status: BookingStatuses.CANCELLED,
      paymentStatus: PaymentStatuses.REFUNDED,
    });
    
    // Set past date
    const cancelDate = new Date();
    cancelDate.setDate(cancelDate.getDate() - 5);
    cancelledBooking.createdAt = cancelDate.toISOString();
    cancelledBooking.cancelledAt = new Date(cancelDate.getTime() + 3600000).toISOString();
    cancelledBooking.cancellationReason = 'Plans changed';
    
    demoStateManager.addBooking(cancelledBooking);
    bookings.push(cancelledBooking);
  }
  
  return bookings;
};

/**
 * Seed trips for driver view
 * Creates trips owned by the demo driver in various statuses
 * Requirements: 3.3
 * 
 * @param {string} driverId - Driver ID
 * @returns {Array} Array of seeded driver trips
 */
export const seedDriverTrips = (driverId) => {
  const trips = [];
  
  // Create scheduled trip (upcoming) with confirmed bookings
  const scheduledTrip = generateTrip({
    driverId,
    source: getCityByName('Mumbai'),
    destination: getCityByName('Pune'),
  });
  scheduledTrip.driverId = driverId;
  scheduledTrip.driver._id = driverId;
  scheduledTrip.status = 'scheduled';
  scheduledTrip.scheduledAt = generateSeededDate(1, 8); // Tomorrow
  scheduledTrip.availableSeats = 2;
  
  demoStateManager.addTrip(scheduledTrip);
  trips.push(scheduledTrip);
  
  // Add confirmed bookings to the scheduled trip (for PIN verification demo)
  const booking1 = generateBooking({
    tripId: scheduledTrip.tripId,
    passengerId: 'demo-passenger-seed-001',
    seats: 1,
    farePerSeat: scheduledTrip.farePerSeat,
    trip: scheduledTrip,
    status: BookingStatuses.CONFIRMED,
    paymentStatus: PaymentStatuses.COMPLETED,
  });
  booking1.passenger = { name: 'Rahul Sharma', phone: '+919876543210' };
  demoStateManager.addBooking(booking1);
  
  const booking2 = generateBooking({
    tripId: scheduledTrip.tripId,
    passengerId: 'demo-passenger-seed-002',
    seats: 1,
    farePerSeat: scheduledTrip.farePerSeat,
    trip: scheduledTrip,
    status: BookingStatuses.CONFIRMED,
    paymentStatus: PaymentStatuses.COMPLETED,
  });
  booking2.passenger = { name: 'Priya Patel', phone: '+919876543215' };
  demoStateManager.addBooking(booking2);
  
  // Create another scheduled trip
  const scheduledTrip2 = generateTrip({
    driverId,
    source: getCityByName('Delhi'),
    destination: getCityByName('Jaipur'),
  });
  scheduledTrip2.driverId = driverId;
  scheduledTrip2.driver._id = driverId;
  scheduledTrip2.status = 'scheduled';
  scheduledTrip2.scheduledAt = generateSeededDate(4, 6);
  
  demoStateManager.addTrip(scheduledTrip2);
  trips.push(scheduledTrip2);
  
  // Create in-progress trip (for tracking demo)
  const inProgressTrip = generateTrip({
    driverId,
    source: getCityByName('Hyderabad'),
    destination: getCityByName('Bangalore'),
  });
  inProgressTrip.driverId = driverId;
  inProgressTrip.driver._id = driverId;
  inProgressTrip.status = 'in_progress';
  inProgressTrip.scheduledAt = new Date().toISOString();
  inProgressTrip.startedAt = new Date().toISOString();
  inProgressTrip.availableSeats = 1;
  
  demoStateManager.addTrip(inProgressTrip);
  trips.push(inProgressTrip);
  
  // Add in-progress booking
  const inProgressBooking = generateBooking({
    tripId: inProgressTrip.tripId,
    passengerId: 'demo-passenger-seed-003',
    seats: 2,
    farePerSeat: inProgressTrip.farePerSeat,
    trip: inProgressTrip,
    status: BookingStatuses.IN_PROGRESS,
    paymentStatus: PaymentStatuses.COMPLETED,
  });
  inProgressBooking.passenger = { name: 'Amit Kumar', phone: '+919876543218' };
  demoStateManager.addBooking(inProgressBooking);
  
  // Create completed trip (past)
  const completedTrip = generateTrip({
    driverId,
    source: getCityByName('Bangalore'),
    destination: getCityByName('Chennai'),
  });
  completedTrip.driverId = driverId;
  completedTrip.driver._id = driverId;
  completedTrip.status = 'completed';
  const pastDate = new Date();
  pastDate.setDate(pastDate.getDate() - 2);
  completedTrip.scheduledAt = pastDate.toISOString();
  completedTrip.completedAt = pastDate.toISOString();
  completedTrip.availableSeats = 0;
  
  demoStateManager.addTrip(completedTrip);
  trips.push(completedTrip);
  
  // Add a booking to the completed trip for earnings
  const tripBooking = generateBooking({
    tripId: completedTrip.tripId,
    passengerId: 'demo-passenger-seed-004',
    seats: 2,
    farePerSeat: completedTrip.farePerSeat,
    trip: completedTrip,
    status: BookingStatuses.COMPLETED,
    paymentStatus: PaymentStatuses.COMPLETED,
  });
  tripBooking.passenger = { name: 'Sneha Reddy', phone: '+919876543220' };
  demoStateManager.addBooking(tripBooking);
  
  // Add earnings from completed trip
  const earnings = tripBooking.totalFare - tripBooking.platformFee;
  demoStateManager.addDriverEarnings(earnings);
  
  return trips;
};

/**
 * Seed demo driver profile
 * @param {string} driverId - Driver ID
 * @returns {Object} Driver profile
 */
export const seedDriverProfile = (driverId) => {
  const driverProfile = generateDriverProfile();
  driverProfile._id = driverId;
  
  demoStateManager.addDriver(driverProfile);
  
  return driverProfile;
};

/**
 * Seed all demo data
 * Main entry point for seeding demo mode with initial data
 * Requirements: 2.1, 2.5, 3.3
 * 
 * @returns {Promise<Object>} Seeding result with counts
 */
export const seedDemoData = async () => {
  // Reset counters for consistent IDs
  resetTripIdCounter();
  resetBookingIdCounter();
  
  // Get current demo configuration
  const role = await getDemoRole();
  const userId = await getDemoUserId();
  
  const passengerId = DEFAULT_USER_IDS.passenger;
  const driverId = DEFAULT_USER_IDS.driver;
  
  // Seed trips for search (available to all users)
  const searchTrips = seedTripsForSearch();
  
  // Seed passenger bookings
  const passengerBookings = seedPassengerBookings(passengerId);
  
  // Seed driver profile and trips
  seedDriverProfile(driverId);
  const driverTrips = seedDriverTrips(driverId);
  
  // Set current user based on role
  if (role === 'passenger') {
    const passengerUser = generateUser('passenger');
    passengerUser._id = passengerId;
    demoStateManager.setCurrentUser(passengerUser);
    demoStateManager.setRoleUser('passenger', passengerUser);
  } else if (role === 'driver') {
    const driverUser = generateUser('driver');
    driverUser._id = driverId;
    demoStateManager.setCurrentUser(driverUser);
    demoStateManager.setRoleUser('driver', driverUser);
  }
  
  isSeeded = true;
  
  const stats = demoStateManager.getStats();
  
  console.log('[Demo Seed] Data seeded:', {
    searchTrips: searchTrips.length,
    passengerBookings: passengerBookings.length,
    driverTrips: driverTrips.length,
    ...stats,
  });
  
  return {
    success: true,
    searchTrips: searchTrips.length,
    passengerBookings: passengerBookings.length,
    driverTrips: driverTrips.length,
    stats,
  };
};

/**
 * Check if demo data has been seeded
 * @returns {boolean}
 */
export const isDataSeeded = () => isSeeded;

/**
 * Clear seeded data flag (for re-seeding)
 */
export const clearSeedData = () => {
  isSeeded = false;
  resetTripIdCounter();
  resetBookingIdCounter();
};

/**
 * Get seeded trips for a specific route
 * @param {string} source - Source city name
 * @param {string} destination - Destination city name
 * @returns {Array} Matching trips
 */
export const getSeededTripsForRoute = (source, destination) => {
  const allTrips = demoStateManager.getAllTrips();
  
  return allTrips.filter(trip => {
    const matchSource = !source || 
      trip.source.city.toLowerCase().includes(source.toLowerCase());
    const matchDest = !destination || 
      trip.destination.city.toLowerCase().includes(destination.toLowerCase());
    
    return matchSource && matchDest && trip.availableSeats > 0;
  });
};

export default {
  seedDemoData,
  seedTripsForSearch,
  seedPassengerBookings,
  seedDriverTrips,
  seedDriverProfile,
  isDataSeeded,
  clearSeedData,
  getSeededTripsForRoute,
  POPULAR_ROUTES,
};
