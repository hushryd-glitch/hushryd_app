/**
 * SOS Button Component
 * 
 * Emergency SOS button that triggers an alert when pressed.
 * Displays confirmation dialog before triggering.
 * Requirements: 8.1
 */

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Vibration,
} from 'react-native';
import { useRouter } from 'expo-router';
import { triggerSOS } from '../../services/sos/sosService';

/**
 * SOS Button Component
 * @param {Object} props
 * @param {string} [props.tripId] - Trip ID if in active trip
 * @param {string} [props.bookingId] - Booking ID if passenger
 * @param {Function} [props.onSOSTriggered] - Callback when SOS is triggered
 * @param {Function} [props.onError] - Callback on error
 * @param {boolean} [props.compact] - Use compact button style
 * @param {Object} [props.style] - Additional container styles
 */
const SOSButton = ({
  tripId,
  bookingId,
  onSOSTriggered,
  onError,
  compact = false,
  style,
}) => {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  /**
   * Handle SOS button press
   * Shows confirmation dialog before triggering
   */
  const handlePress = useCallback(() => {
    // Vibrate to provide haptic feedback
    Vibration.vibrate(100);

    Alert.alert(
      '🆘 Emergency SOS',
      'Are you sure you want to trigger an SOS alert? This will notify emergency services and your emergency contacts.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Yes, Send SOS',
          style: 'destructive',
          onPress: handleTriggerSOS,
        },
      ],
      { cancelable: true }
    );
  }, []);

  /**
   * Trigger the SOS alert
   */
  const handleTriggerSOS = useCallback(async () => {
    setLoading(true);

    try {
      const response = await triggerSOS(tripId, bookingId);

      if (response.success) {
        // Vibrate to confirm SOS was sent
        Vibration.vibrate([0, 200, 100, 200]);

        // Call callback if provided
        onSOSTriggered?.(response);

        // Navigate to active SOS screen
        router.push({
          pathname: '/sos/active',
          params: {
            alertId: response.alertId,
            tripId: tripId || '',
            bookingId: bookingId || '',
          },
        });
      } else {
        // Show error
        Alert.alert(
          'SOS Failed',
          response.error || 'Unable to send SOS alert. Please try again or call emergency services directly.',
          [
            { text: 'OK' },
            {
              text: 'Retry',
              onPress: handleTriggerSOS,
            },
          ]
        );
        onError?.(new Error(response.error));
      }
    } catch (error) {
      console.error('Error triggering SOS:', error);
      Alert.alert(
        'SOS Failed',
        'An unexpected error occurred. Please try again or call emergency services directly.',
        [{ text: 'OK' }]
      );
      onError?.(error);
    } finally {
      setLoading(false);
    }
  }, [tripId, bookingId, onSOSTriggered, onError, router]);

  if (compact) {
    return (
      <TouchableOpacity
        style={[styles.compactButton, style]}
        onPress={handlePress}
        disabled={loading}
        accessibilityLabel="Emergency SOS button"
        accessibilityHint="Double tap to trigger an emergency SOS alert"
        accessibilityRole="button"
      >
        {loading ? (
          <ActivityIndicator size="small" color="#fff" />
        ) : (
          <Text style={styles.compactButtonText}>🆘</Text>
        )}
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      style={[styles.button, loading && styles.buttonDisabled, style]}
      onPress={handlePress}
      disabled={loading}
      accessibilityLabel="Emergency SOS button"
      accessibilityHint="Double tap to trigger an emergency SOS alert"
      accessibilityRole="button"
    >
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color="#fff" />
          <Text style={styles.loadingText}>Sending SOS...</Text>
        </View>
      ) : (
        <View style={styles.buttonContent}>
          <Text style={styles.buttonIcon}>🆘</Text>
          <Text style={styles.buttonText}>SOS</Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    backgroundColor: '#DC2626',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#DC2626',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
    minWidth: 100,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  buttonIcon: {
    fontSize: 20,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 1,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  loadingText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  compactButton: {
    backgroundColor: '#DC2626',
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#DC2626',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  compactButtonText: {
    fontSize: 24,
  },
});

export default SOSButton;
