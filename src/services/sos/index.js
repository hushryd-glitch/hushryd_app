/**
 * SOS Service Exports
 */

export {
  triggerSOS,
  cancelSOS,
  resolveSOSWithFeedback,
  getActiveSOSAlert,
  getEmergencyContacts,
  getHighAccuracyLocation,
  buildSOSPayload,
  validateSOSPayload,
  clearLocalSOSState,
  STORAGE_KEYS,
} from './sosService';

export { default } from './sosService';
