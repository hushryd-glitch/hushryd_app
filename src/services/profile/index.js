/**
 * Profile Service Exports
 */

export {
  validateProfileName,
  validateEmail,
  validateProfileUpdate,
  getProfile,
  updateProfile,
  uploadProfilePhoto,
  getEmergencyContacts,
  addEmergencyContact,
  updateEmergencyContact,
  deleteEmergencyContact,
  validateEmergencyContact,
  applyContactOperations,
  default as profileService,
} from './profileService';
