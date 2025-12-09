/**
 * Permission Service for HushRyd Mobile App
 * 
 * Handles requesting and checking device permissions with clear explanations.
 * Requirements: 13.1, 13.2
 */

import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import { Alert, Linking, Platform } from 'react-native';

/**
 * @typedef {Object} PermissionResult
 * @property {boolean} granted - Whether permission was granted
 * @property {string} status - Permission status ('granted', 'denied', 'undetermined')
 * @property {boolean} canAskAgain - Whether we can ask for permission again
 */

/**
 * Permission explanations for user-friendly messages
 */
const PERMISSION_EXPLANATIONS = {
  location: {
    title: 'Location Permission Required',
    message: 'HushRyd needs access to your location to show nearby rides, track your trip in real-time, and enable SOS emergency features for your safety.',
    backgroundMessage: 'HushRyd needs background location access to continue tracking your trip even when the app is minimized, ensuring accurate ETA updates and safety monitoring.',
  },
  camera: {
    title: 'Camera Permission Required',
    message: 'HushRyd needs camera access to capture photos of your documents for driver verification. Your photos are securely uploaded and used only for verification purposes.',
  },
  mediaLibrary: {
    title: 'Photo Library Permission Required',
    message: 'HushRyd needs access to your photo library to select existing photos for document upload or profile picture.',
  },
  notifications: {
    title: 'Notification Permission Required',
    message: 'HushRyd would like to send you notifications about booking updates, trip reminders, and important safety alerts.',
  },
};

/**
 * Show permission explanation alert
 * @param {string} permissionType - Type of permission
 * @param {boolean} isBackground - Whether this is for background permission
 * @returns {Promise<boolean>} - Whether user wants to proceed
 */
const showPermissionExplanation = (permissionType, isBackground = false) => {
  return new Promise((resolve) => {
    const explanation = PERMISSION_EXPLANATIONS[permissionType];
    if (!explanation) {
      resolve(true);
      return;
    }

    const message = isBackground && explanation.backgroundMessage 
      ? explanation.backgroundMessage 
      : explanation.message;

    Alert.alert(
      explanation.title,
      message,
      [
        {
          text: 'Not Now',
          style: 'cancel',
          onPress: () => resolve(false),
        },
        {
          text: 'Continue',
          onPress: () => resolve(true),
        },
      ],
      { cancelable: false }
    );
  });
};

/**
 * Show settings redirect alert when permission is permanently denied
 * @param {string} permissionType - Type of permission
 */
const showSettingsAlert = (permissionType) => {
  const explanation = PERMISSION_EXPLANATIONS[permissionType];
  const title = explanation?.title || 'Permission Required';
  
  Alert.alert(
    title,
    'This permission was previously denied. Please enable it in your device settings to use this feature.',
    [
      {
        text: 'Cancel',
        style: 'cancel',
      },
      {
        text: 'Open Settings',
        onPress: () => Linking.openSettings(),
      },
    ]
  );
};

/**
 * Request foreground location permission
 * @param {boolean} showExplanation - Whether to show explanation before requesting
 * @returns {Promise<PermissionResult>}
 */
export const requestLocationPermission = async (showExplanation = true) => {
  try {
    // Check current status first
    const { status: currentStatus } = await Location.getForegroundPermissionsAsync();
    
    if (currentStatus === 'granted') {
      return { granted: true, status: 'granted', canAskAgain: true };
    }

    // Show explanation if requested
    if (showExplanation) {
      const proceed = await showPermissionExplanation('location');
      if (!proceed) {
        return { granted: false, status: 'denied', canAskAgain: true };
      }
    }

    // Request permission
    const { status, canAskAgain } = await Location.requestForegroundPermissionsAsync();
    
    if (status !== 'granted' && !canAskAgain) {
      showSettingsAlert('location');
    }

    return {
      granted: status === 'granted',
      status,
      canAskAgain: canAskAgain !== false,
    };
  } catch (error) {
    console.error('Error requesting location permission:', error);
    return { granted: false, status: 'error', canAskAgain: true };
  }
};

/**
 * Request background location permission
 * @param {boolean} showExplanation - Whether to show explanation before requesting
 * @returns {Promise<PermissionResult>}
 */
export const requestBackgroundLocationPermission = async (showExplanation = true) => {
  try {
    // First ensure foreground permission is granted
    const foregroundResult = await requestLocationPermission(false);
    if (!foregroundResult.granted) {
      return foregroundResult;
    }

    // Check current background status
    const { status: currentStatus } = await Location.getBackgroundPermissionsAsync();
    
    if (currentStatus === 'granted') {
      return { granted: true, status: 'granted', canAskAgain: true };
    }

    // Show explanation if requested
    if (showExplanation) {
      const proceed = await showPermissionExplanation('location', true);
      if (!proceed) {
        return { granted: false, status: 'denied', canAskAgain: true };
      }
    }

    // Request background permission
    const { status, canAskAgain } = await Location.requestBackgroundPermissionsAsync();
    
    if (status !== 'granted' && !canAskAgain) {
      showSettingsAlert('location');
    }

    return {
      granted: status === 'granted',
      status,
      canAskAgain: canAskAgain !== false,
    };
  } catch (error) {
    console.error('Error requesting background location permission:', error);
    return { granted: false, status: 'error', canAskAgain: true };
  }
};

/**
 * Request camera permission
 * @param {boolean} showExplanation - Whether to show explanation before requesting
 * @returns {Promise<PermissionResult>}
 */
export const requestCameraPermission = async (showExplanation = true) => {
  try {
    // Check current status first
    const { status: currentStatus } = await ImagePicker.getCameraPermissionsAsync();
    
    if (currentStatus === 'granted') {
      return { granted: true, status: 'granted', canAskAgain: true };
    }

    // Show explanation if requested
    if (showExplanation) {
      const proceed = await showPermissionExplanation('camera');
      if (!proceed) {
        return { granted: false, status: 'denied', canAskAgain: true };
      }
    }

    // Request permission
    const { status, canAskAgain } = await ImagePicker.requestCameraPermissionsAsync();
    
    if (status !== 'granted' && !canAskAgain) {
      showSettingsAlert('camera');
    }

    return {
      granted: status === 'granted',
      status,
      canAskAgain: canAskAgain !== false,
    };
  } catch (error) {
    console.error('Error requesting camera permission:', error);
    return { granted: false, status: 'error', canAskAgain: true };
  }
};

/**
 * Request media library permission
 * @param {boolean} showExplanation - Whether to show explanation before requesting
 * @returns {Promise<PermissionResult>}
 */
export const requestMediaLibraryPermission = async (showExplanation = true) => {
  try {
    // Check current status first
    const { status: currentStatus } = await ImagePicker.getMediaLibraryPermissionsAsync();
    
    if (currentStatus === 'granted') {
      return { granted: true, status: 'granted', canAskAgain: true };
    }

    // Show explanation if requested
    if (showExplanation) {
      const proceed = await showPermissionExplanation('mediaLibrary');
      if (!proceed) {
        return { granted: false, status: 'denied', canAskAgain: true };
      }
    }

    // Request permission
    const { status, canAskAgain } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    
    if (status !== 'granted' && !canAskAgain) {
      showSettingsAlert('mediaLibrary');
    }

    return {
      granted: status === 'granted',
      status,
      canAskAgain: canAskAgain !== false,
    };
  } catch (error) {
    console.error('Error requesting media library permission:', error);
    return { granted: false, status: 'error', canAskAgain: true };
  }
};

/**
 * Check if location permission is granted
 * @returns {Promise<boolean>}
 */
export const hasLocationPermission = async () => {
  try {
    const { status } = await Location.getForegroundPermissionsAsync();
    return status === 'granted';
  } catch (error) {
    console.error('Error checking location permission:', error);
    return false;
  }
};

/**
 * Check if background location permission is granted
 * @returns {Promise<boolean>}
 */
export const hasBackgroundLocationPermission = async () => {
  try {
    const { status } = await Location.getBackgroundPermissionsAsync();
    return status === 'granted';
  } catch (error) {
    console.error('Error checking background location permission:', error);
    return false;
  }
};

/**
 * Check if camera permission is granted
 * @returns {Promise<boolean>}
 */
export const hasCameraPermission = async () => {
  try {
    const { status } = await ImagePicker.getCameraPermissionsAsync();
    return status === 'granted';
  } catch (error) {
    console.error('Error checking camera permission:', error);
    return false;
  }
};

/**
 * Check if media library permission is granted
 * @returns {Promise<boolean>}
 */
export const hasMediaLibraryPermission = async () => {
  try {
    const { status } = await ImagePicker.getMediaLibraryPermissionsAsync();
    return status === 'granted';
  } catch (error) {
    console.error('Error checking media library permission:', error);
    return false;
  }
};

/**
 * Get all permission statuses
 * @returns {Promise<Object>}
 */
export const getAllPermissionStatuses = async () => {
  const [location, backgroundLocation, camera, mediaLibrary] = await Promise.all([
    hasLocationPermission(),
    hasBackgroundLocationPermission(),
    hasCameraPermission(),
    hasMediaLibraryPermission(),
  ]);

  return {
    location,
    backgroundLocation,
    camera,
    mediaLibrary,
  };
};

export default {
  requestLocationPermission,
  requestBackgroundLocationPermission,
  requestCameraPermission,
  requestMediaLibraryPermission,
  hasLocationPermission,
  hasBackgroundLocationPermission,
  hasCameraPermission,
  hasMediaLibraryPermission,
  getAllPermissionStatuses,
  PERMISSION_EXPLANATIONS,
};
