/**
 * Demo Mode Handlers Index
 * 
 * Exports all mock handlers and provides a single registration function.
 */

import authHandlers, { registerAuthHandlers } from './authHandlers';
import searchHandlers, { registerSearchHandlers } from './searchHandlers';
import bookingHandlers, { registerBookingHandlers } from './bookingHandlers';
import tripHandlers, { registerTripHandlers } from './tripHandlers';
import locationHandlers, { registerLocationHandlers } from './locationHandlers';
import profileHandlers, { registerProfileHandlers } from './profileHandlers';
import sosHandlers, { registerSOSHandlers } from './sosHandlers';
import trackingHandlers, { registerTrackingHandlers } from './trackingHandlers';

/**
 * Register all demo mode handlers with the interceptor
 * Call this once during app initialization when demo mode is enabled
 */
export const registerAllHandlers = () => {
  registerAuthHandlers();
  registerSearchHandlers();
  registerBookingHandlers();
  registerTripHandlers();
  registerLocationHandlers();
  registerProfileHandlers();
  registerSOSHandlers();
  registerTrackingHandlers();
};

export {
  authHandlers,
  searchHandlers,
  bookingHandlers,
  tripHandlers,
  locationHandlers,
  profileHandlers,
  sosHandlers,
  trackingHandlers,
  registerAuthHandlers,
  registerSearchHandlers,
  registerBookingHandlers,
  registerTripHandlers,
  registerLocationHandlers,
  registerProfileHandlers,
  registerSOSHandlers,
  registerTrackingHandlers,
};

export default {
  registerAllHandlers,
  authHandlers,
  searchHandlers,
  bookingHandlers,
  tripHandlers,
  locationHandlers,
  profileHandlers,
  sosHandlers,
  trackingHandlers,
};
