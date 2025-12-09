/**
 * Push Notification Service for HushRyd Mobile App
 * 
 * Handles push notification registration, handling, and preferences.
 * Requirements: 7.1, 7.2, 7.3, 7.4, 7.5
 */

import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import api from '../api';
import { parseNotificationPayload, getDeepLinkPath } from './notificationUtils';

// Re-export utility functions for convenience
export { parseNotificationPayload, getDeepLinkPath };

/**
 * @typedef {Object} Notification
 * @property {string} title
 * @property {string} body
 * @property {NotificationData} data
 */

/**
 * @typedef {Object} NotificationData
 * @property {'booking_update'|'trip_update'|'sos_alert'|'payment'|'general'} type
 * @property {string} resourceId
 * @property {string} [action]
 */

/**
 * @typedef {Object} NotificationPreferences
 * @property {boolean} bookingUpdates
 * @property {boolean} tripReminders
 * @property {boolean} promotions
 * @property {boolean} sosAlerts
 */

/**
 * @typedef {Object} ParsedNotification
 * @property {string} title
 * @property {string} body
 * @property {NotificationData} data
 * @property {string} id
 */

// Configure notification behavior (wrapped in try-catch for Expo Go compatibility)
try {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
} catch (error) {
  console.warn('Could not set notification handler:', error.message);
}

// Notification listeners storage
let notificationListener = null;
let responseListener = null;
let foregroundHandler = null;

/**
 * Check if push notifications are available
 * Push notifications are not available in Expo Go since SDK 53
 * @returns {boolean}
 */
const isPushNotificationsAvailable = () => {
  try {
    // Check if we're in Expo Go by checking for the expo-notifications native module
    // In Expo Go SDK 53+, remote notifications are not supported
    return Device.isDevice;
  } catch {
    return false;
  }
};

/**
 * Register device for push notifications
 * @returns {Promise<string|null>} Expo push token or null if failed
 */
export const registerForPushNotifications = async () => {
  try {
    // Check if running on physical device
    if (!Device.isDevice) {
      console.warn('Push notifications require a physical device');
      return null;
    }

    // Check existing permissions
    let existingStatus;
    try {
      const permResult = await Notifications.getPermissionsAsync();
      existingStatus = permResult.status;
    } catch (permError) {
      // This can fail in Expo Go SDK 53+ for Android
      console.warn('Push notifications not available in this environment:', permError.message);
      return null;
    }
    
    let finalStatus = existingStatus;

    // Request permission if not granted
    if (existingStatus !== 'granted') {
      try {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      } catch (reqError) {
        console.warn('Could not request notification permissions:', reqError.message);
        return null;
      }
    }

    if (finalStatus !== 'granted') {
      console.warn('Push notification permission not granted');
      return null;
    }

    // Get Expo push token
    let token;
    try {
      const tokenData = await Notifications.getExpoPushTokenAsync({
        projectId: process.env.EXPO_PROJECT_ID,
      });
      token = tokenData.data;
    } catch (tokenError) {
      // This will fail in Expo Go SDK 53+ for Android
      // The error message mentions using a development build
      if (tokenError.message?.includes('expo-notifications') || 
          tokenError.message?.includes('development build') ||
          tokenError.message?.includes('Expo Go')) {
        console.warn('Push notifications are not available in Expo Go. Use a development build for full functionality.');
        return null;
      }
      throw tokenError;
    }

    // Configure Android channel
    if (Platform.OS === 'android') {
      try {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'Default',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#FF6B35',
        });
      } catch (channelError) {
        console.warn('Could not set notification channel:', channelError.message);
      }
    }

    // Register token with backend
    await registerTokenWithBackend(token);

    return token;
  } catch (error) {
    console.error('Error registering for push notifications:', error);
    return null;
  }
};

/**
 * Register push token with backend
 * @param {string} token - Expo push token
 * @returns {Promise<boolean>}
 */
const registerTokenWithBackend = async (token) => {
  try {
    const response = await api.post('/notifications/register-device', {
      token,
      platform: Platform.OS,
      deviceId: Device.deviceName || 'unknown',
    });
    return response.success;
  } catch (error) {
    console.error('Error registering token with backend:', error);
    return false;
  }
};

/**
 * Handle incoming notification when app is in foreground
 * @param {Object} notification - Notification object
 * @param {Function} onForegroundNotification - Callback for foreground notifications
 */
export const handleNotification = (notification, onForegroundNotification) => {
  const parsed = parseNotificationPayload(notification);
  if (parsed && onForegroundNotification) {
    onForegroundNotification(parsed);
  }
};

/**
 * Handle notification response (when user taps notification)
 * @param {Object} response - Notification response object
 * @param {Function} navigate - Navigation function
 */
export const handleNotificationResponse = (response, navigate) => {
  const notification = response.notification;
  const parsed = parseNotificationPayload(notification);
  
  if (parsed && navigate) {
    const path = getDeepLinkPath(parsed.data);
    navigate(path);
  }
};

/**
 * Set up notification listeners
 * @param {Function} onForegroundNotification - Callback for foreground notifications
 * @param {Function} navigate - Navigation function for deep linking
 * @returns {Function} Cleanup function to remove listeners
 */
export const setupNotificationListeners = (onForegroundNotification, navigate) => {
  try {
    // Listen for notifications received while app is foregrounded
    notificationListener = Notifications.addNotificationReceivedListener((notification) => {
      handleNotification(notification, onForegroundNotification);
    });

    // Listen for notification responses (user taps notification)
    responseListener = Notifications.addNotificationResponseReceivedListener((response) => {
      handleNotificationResponse(response, navigate);
    });
  } catch (error) {
    // This can fail in Expo Go SDK 53+ for Android
    console.warn('Could not set up notification listeners:', error.message);
  }

  // Return cleanup function
  return () => {
    try {
      if (notificationListener) {
        Notifications.removeNotificationSubscription(notificationListener);
        notificationListener = null;
      }
      if (responseListener) {
        Notifications.removeNotificationSubscription(responseListener);
        responseListener = null;
      }
    } catch (error) {
      console.warn('Error cleaning up notification listeners:', error.message);
    }
  };
};

/**
 * Update notification preferences
 * @param {NotificationPreferences} preferences - User preferences
 * @returns {Promise<boolean>}
 */
export const updateNotificationPreferences = async (preferences) => {
  try {
    const response = await api.put('/notifications/preferences', preferences);
    return response.success;
  } catch (error) {
    console.error('Error updating notification preferences:', error);
    return false;
  }
};

/**
 * Get notification preferences from backend
 * @returns {Promise<NotificationPreferences|null>}
 */
export const getNotificationPreferences = async () => {
  try {
    const response = await api.get('/notifications/preferences');
    if (response.success) {
      return response.data;
    }
    return null;
  } catch (error) {
    console.error('Error getting notification preferences:', error);
    return null;
  }
};

/**
 * Schedule a local notification
 * @param {string} title - Notification title
 * @param {string} body - Notification body
 * @param {Object} data - Additional data
 * @param {number} seconds - Delay in seconds
 * @returns {Promise<string>} Notification identifier
 */
export const scheduleLocalNotification = async (title, body, data = {}, seconds = 1) => {
  const identifier = await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      data,
    },
    trigger: { seconds },
  });
  return identifier;
};

/**
 * Cancel a scheduled notification
 * @param {string} identifier - Notification identifier
 */
export const cancelScheduledNotification = async (identifier) => {
  await Notifications.cancelScheduledNotificationAsync(identifier);
};

/**
 * Cancel all scheduled notifications
 */
export const cancelAllScheduledNotifications = async () => {
  await Notifications.cancelAllScheduledNotificationsAsync();
};

/**
 * Get badge count
 * @returns {Promise<number>}
 */
export const getBadgeCount = async () => {
  return await Notifications.getBadgeCountAsync();
};

/**
 * Set badge count
 * @param {number} count - Badge count
 */
export const setBadgeCount = async (count) => {
  await Notifications.setBadgeCountAsync(count);
};

export default {
  registerForPushNotifications,
  parseNotificationPayload,
  getDeepLinkPath,
  handleNotification,
  handleNotificationResponse,
  setupNotificationListeners,
  updateNotificationPreferences,
  getNotificationPreferences,
  scheduleLocalNotification,
  cancelScheduledNotification,
  cancelAllScheduledNotifications,
  getBadgeCount,
  setBadgeCount,
};
