/**
 * In-App Notification Banner Component
 * 
 * Displays a banner when push notifications arrive while the app is in foreground.
 * Shows notification title, body, and allows tap to navigate or dismiss.
 * Requirements: 7.4
 */

import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  PanResponder,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getNotificationTypeDisplayName } from '../../services/notifications/notificationUtils';

/**
 * @typedef {Object} InAppBannerProps
 * @property {string} title - Notification title
 * @property {string} body - Notification body text
 * @property {'booking_update'|'trip_update'|'sos_alert'|'payment'|'general'} [type] - Notification type
 * @property {Function} onDismiss - Callback when banner is dismissed
 * @property {Function} onPress - Callback when banner is tapped
 * @property {number} [autoDismissMs] - Auto dismiss after milliseconds (default: 5000, 0 to disable)
 */

/**
 * Get icon for notification type
 * @param {string} type - Notification type
 * @returns {string} Emoji icon
 */
const getNotificationIcon = (type) => {
  switch (type) {
    case 'booking_update':
      return '🎫';
    case 'trip_update':
      return '🚗';
    case 'sos_alert':
      return '🚨';
    case 'payment':
      return '💳';
    case 'general':
    default:
      return '🔔';
  }
};

/**
 * Get background color for notification type
 * @param {string} type - Notification type
 * @returns {string} Background color
 */
const getBackgroundColor = (type) => {
  switch (type) {
    case 'sos_alert':
      return '#ef4444'; // Red for emergency
    case 'payment':
      return '#10b981'; // Green for payment
    case 'booking_update':
      return '#3b82f6'; // Blue for booking
    case 'trip_update':
      return '#8b5cf6'; // Purple for trip
    case 'general':
    default:
      return '#1f2937'; // Dark gray for general
  }
};

/**
 * In-App Notification Banner
 * @param {InAppBannerProps} props
 * @returns {JSX.Element}
 */
export const InAppBanner = ({
  title,
  body,
  type = 'general',
  onDismiss,
  onPress,
  autoDismissMs = 5000,
}) => {
  const insets = useSafeAreaInsets();
  const translateY = useRef(new Animated.Value(-100)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const autoDismissTimer = useRef(null);

  // Pan responder for swipe to dismiss
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        return Math.abs(gestureState.dy) > 5;
      },
      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dy < 0) {
          translateY.setValue(gestureState.dy);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dy < -50 || gestureState.vy < -0.5) {
          // Swipe up to dismiss
          dismissBanner();
        } else {
          // Snap back
          Animated.spring(translateY, {
            toValue: 0,
            useNativeDriver: true,
            tension: 100,
            friction: 10,
          }).start();
        }
      },
    })
  ).current;

  // Animate banner in
  useEffect(() => {
    Animated.parallel([
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        tension: 80,
        friction: 12,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();

    // Set up auto dismiss
    if (autoDismissMs > 0) {
      autoDismissTimer.current = setTimeout(() => {
        dismissBanner();
      }, autoDismissMs);
    }

    return () => {
      if (autoDismissTimer.current) {
        clearTimeout(autoDismissTimer.current);
      }
    };
  }, []);

  const dismissBanner = () => {
    if (autoDismissTimer.current) {
      clearTimeout(autoDismissTimer.current);
    }

    Animated.parallel([
      Animated.timing(translateY, {
        toValue: -100,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      if (onDismiss) {
        onDismiss();
      }
    });
  };

  const handlePress = () => {
    if (autoDismissTimer.current) {
      clearTimeout(autoDismissTimer.current);
    }
    if (onPress) {
      onPress();
    }
  };

  const backgroundColor = getBackgroundColor(type);
  const icon = getNotificationIcon(type);
  const typeLabel = getNotificationTypeDisplayName(type);

  return (
    <Animated.View
      style={[
        styles.container,
        {
          paddingTop: insets.top + 8,
          backgroundColor,
          transform: [{ translateY }],
          opacity,
        },
      ]}
      {...panResponder.panHandlers}
    >
      <TouchableOpacity
        style={styles.content}
        onPress={handlePress}
        activeOpacity={0.9}
      >
        <View style={styles.iconContainer}>
          <Text style={styles.icon}>{icon}</Text>
        </View>
        
        <View style={styles.textContainer}>
          <View style={styles.header}>
            <Text style={styles.typeLabel}>{typeLabel}</Text>
          </View>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          {body ? (
            <Text style={styles.body} numberOfLines={2}>
              {body}
            </Text>
          ) : null}
        </View>

        <TouchableOpacity
          style={styles.dismissButton}
          onPress={dismissBanner}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Text style={styles.dismissText}>✕</Text>
        </TouchableOpacity>
      </TouchableOpacity>

      <View style={styles.swipeHint}>
        <View style={styles.swipeBar} />
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 9999,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  icon: {
    fontSize: 20,
  },
  textContainer: {
    flex: 1,
    marginRight: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  typeLabel: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  title: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 2,
  },
  body: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 13,
    lineHeight: 18,
  },
  dismissButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dismissText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  swipeHint: {
    alignItems: 'center',
    paddingBottom: 8,
  },
  swipeBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
});

export default InAppBanner;
