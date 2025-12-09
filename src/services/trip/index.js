/**
 * Trip Service Index
 * 
 * Exports trip service functions for driver trip management.
 * Requirements: 5.1, 5.2
 */

export {
  createTrip,
  getDriverTrips,
  getTripById,
  startTrip,
  completeTrip,
  cancelTrip,
  getDriverVehicles,
  getDriverStatus,
  calculateHaversineDistance,
  estimateRoadDistance,
  estimateDuration,
} from './tripService';

export { default } from './tripService';
