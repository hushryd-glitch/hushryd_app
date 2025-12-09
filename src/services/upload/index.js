/**
 * Upload Service Index
 * 
 * Exports upload service functionality.
 */

export {
  DOCUMENT_TYPES,
  requestCameraPermission,
  requestMediaLibraryPermission,
  hasCameraPermission,
  hasMediaLibraryPermission,
  captureImage,
  pickImage,
  calculateProgress,
  uploadDocument,
  uploadMultipleDocuments,
} from './uploadService';

export { default } from './uploadService';
