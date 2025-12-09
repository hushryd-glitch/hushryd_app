/**
 * Upload Service for HushRyd Mobile App
 * 
 * Provides document upload functionality with progress tracking.
 * Requirements: 4.2, 4.3, 4.4
 */

import * as ImagePicker from 'expo-image-picker';
import { Camera } from 'expo-camera';
import { post } from '../api';
import { API_BASE_URL } from '../api/config';
import { calculateProgress } from './uploadUtils';

/**
 * @typedef {Object} UploadProgress
 * @property {number} progress - Progress percentage (0-100)
 * @property {number} loaded - Bytes loaded
 * @property {number} total - Total bytes
 */

/**
 * @typedef {Object} UploadResult
 * @property {boolean} success
 * @property {string} [url] - Uploaded file URL
 * @property {string} [documentId] - Document ID from backend
 * @property {string} [error]
 * @property {string} [code]
 */

/**
 * @typedef {Object} ImageAsset
 * @property {string} uri - Local file URI
 * @property {number} [width] - Image width
 * @property {number} [height] - Image height
 * @property {string} [type] - MIME type
 * @property {string} [fileName] - File name
 * @property {number} [fileSize] - File size in bytes
 */

/**
 * @typedef {Object} PickImageOptions
 * @property {boolean} [allowsEditing] - Allow image editing
 * @property {number[]} [aspect] - Aspect ratio [width, height]
 * @property {number} [quality] - Image quality (0-1)
 */

/**
 * Document types supported for upload
 */
export const DOCUMENT_TYPES = {
  DRIVING_LICENSE: 'driving_license',
  VEHICLE_RC: 'vehicle_rc',
  INSURANCE: 'insurance',
  PERMIT: 'permit',
  PROFILE_PHOTO: 'profile_photo',
  VEHICLE_PHOTO: 'vehicle_photo',
};

/**
 * Request camera permissions
 * @returns {Promise<boolean>} Whether permission was granted
 */
export const requestCameraPermission = async () => {
  const { status } = await Camera.requestCameraPermissionsAsync();
  return status === 'granted';
};

/**
 * Request media library permissions
 * @returns {Promise<boolean>} Whether permission was granted
 */
export const requestMediaLibraryPermission = async () => {
  const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
  return status === 'granted';
};

/**
 * Check if camera permission is granted
 * @returns {Promise<boolean>}
 */
export const hasCameraPermission = async () => {
  const { status } = await Camera.getCameraPermissionsAsync();
  return status === 'granted';
};

/**
 * Check if media library permission is granted
 * @returns {Promise<boolean>}
 */
export const hasMediaLibraryPermission = async () => {
  const { status } = await ImagePicker.getMediaLibraryPermissionsAsync();
  return status === 'granted';
};

/**
 * Launch camera to capture image
 * @param {PickImageOptions} [options] - Camera options
 * @returns {Promise<ImageAsset|null>} Captured image or null if cancelled
 */
export const captureImage = async (options = {}) => {
  const hasPermission = await hasCameraPermission();
  if (!hasPermission) {
    const granted = await requestCameraPermission();
    if (!granted) {
      return null;
    }
  }

  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ['images'],
    allowsEditing: options.allowsEditing ?? true,
    aspect: options.aspect ?? [4, 3],
    quality: options.quality ?? 0.8,
  });

  if (result.canceled || !result.assets || result.assets.length === 0) {
    return null;
  }

  const asset = result.assets[0];
  return {
    uri: asset.uri,
    width: asset.width,
    height: asset.height,
    type: asset.mimeType || 'image/jpeg',
    fileName: asset.fileName || `photo_${Date.now()}.jpg`,
    fileSize: asset.fileSize,
  };
};

/**
 * Pick image from device gallery
 * @param {PickImageOptions} [options] - Picker options
 * @returns {Promise<ImageAsset|null>} Selected image or null if cancelled
 */
export const pickImage = async (options = {}) => {
  const hasPermission = await hasMediaLibraryPermission();
  if (!hasPermission) {
    const granted = await requestMediaLibraryPermission();
    if (!granted) {
      return null;
    }
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: options.allowsEditing ?? true,
    aspect: options.aspect ?? [4, 3],
    quality: options.quality ?? 0.8,
  });

  if (result.canceled || !result.assets || result.assets.length === 0) {
    return null;
  }

  const asset = result.assets[0];
  return {
    uri: asset.uri,
    width: asset.width,
    height: asset.height,
    type: asset.mimeType || 'image/jpeg',
    fileName: asset.fileName || `photo_${Date.now()}.jpg`,
    fileSize: asset.fileSize,
  };
};

// Re-export calculateProgress from uploadUtils for backward compatibility
export { calculateProgress } from './uploadUtils';

/**
 * Upload document to backend with progress tracking
 * @param {ImageAsset} image - Image to upload
 * @param {string} documentType - Type of document (from DOCUMENT_TYPES)
 * @param {Function} [onProgress] - Progress callback (receives UploadProgress)
 * @returns {Promise<UploadResult>}
 */
export const uploadDocument = async (image, documentType, onProgress) => {
  try {
    // Create form data
    const formData = new FormData();
    formData.append('document', {
      uri: image.uri,
      type: image.type || 'image/jpeg',
      name: image.fileName || `${documentType}_${Date.now()}.jpg`,
    });
    formData.append('documentType', documentType);

    // Initial progress callback
    if (onProgress) {
      onProgress({ progress: 0, loaded: 0, total: image.fileSize || 0 });
    }

    // Create XMLHttpRequest for progress tracking
    return new Promise((resolve) => {
      const xhr = new XMLHttpRequest();
      
      xhr.upload.addEventListener('progress', (event) => {
        if (event.lengthComputable && onProgress) {
          const progress = calculateProgress(event.loaded, event.total);
          onProgress({
            progress,
            loaded: event.loaded,
            total: event.total,
          });
        }
      });

      xhr.addEventListener('load', () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const response = JSON.parse(xhr.responseText);
            // Ensure final progress is 100 on success
            if (onProgress) {
              onProgress({ progress: 100, loaded: image.fileSize || 0, total: image.fileSize || 0 });
            }
            resolve({
              success: true,
              url: response.url || response.data?.url,
              documentId: response.documentId || response.data?.documentId,
            });
          } catch {
            resolve({
              success: false,
              error: 'Invalid response from server',
              code: 'PARSE_ERROR',
            });
          }
        } else {
          resolve({
            success: false,
            error: `Upload failed with status ${xhr.status}`,
            code: 'UPLOAD_ERROR',
          });
        }
      });

      xhr.addEventListener('error', () => {
        resolve({
          success: false,
          error: 'Network error during upload',
          code: 'NETWORK_ERROR',
        });
      });

      xhr.addEventListener('timeout', () => {
        resolve({
          success: false,
          error: 'Upload timed out',
          code: 'TIMEOUT_ERROR',
        });
      });

      xhr.open('POST', `${API_BASE_URL}/driver/documents/upload`);
      xhr.timeout = 60000; // 60 second timeout for uploads
      xhr.send(formData);
    });
  } catch (error) {
    return {
      success: false,
      error: error.message || 'Upload failed',
      code: 'UPLOAD_ERROR',
    };
  }
};

/**
 * Upload multiple documents with progress tracking
 * @param {Array<{image: ImageAsset, documentType: string}>} documents - Documents to upload
 * @param {Function} [onProgress] - Progress callback (receives overall progress 0-100)
 * @returns {Promise<{success: boolean, results: UploadResult[], failedCount: number}>}
 */
export const uploadMultipleDocuments = async (documents, onProgress) => {
  const results = [];
  let completedCount = 0;

  for (const doc of documents) {
    const result = await uploadDocument(doc.image, doc.documentType, (progress) => {
      if (onProgress) {
        // Calculate overall progress
        const docProgress = progress.progress / 100;
        const overallProgress = ((completedCount + docProgress) / documents.length) * 100;
        onProgress(Math.round(overallProgress));
      }
    });
    
    results.push(result);
    completedCount++;
    
    if (onProgress) {
      onProgress(Math.round((completedCount / documents.length) * 100));
    }
  }

  const failedCount = results.filter(r => !r.success).length;
  
  return {
    success: failedCount === 0,
    results,
    failedCount,
  };
};

export default {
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
};
