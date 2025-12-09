/**
 * BookingConfirmation Component
 * 
 * Displays booking confirmation with verification code prominently.
 * Requirements: 3.5, 7.2
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Share,
} from 'react-native';

/**
 * @typedef {Object} BookingConfirmationProps
 * @property {Object} booking - Booking details
 * @property {string} booking.id - Booking ID
 * @property {string} booking.bookingId - Human-readable booking ID
 * @property {string} booking.pin - 4-digit verification PIN (legacy)
 * @property {string} booking.verificationCode - 4-digit verification code for ride start
 * @property {number} booking.seats - Number of seats booked
 * @property {number} booking.totalFare - Total fare amount
 * @property {Object} booking.trip - Trip details
 * @property {Function} [onViewBooking] - Callback to view booking details
 * @property {Function} [onGoHome] - Callback to go to home screen
 */

/**
 * BookingConfirmation component showing success message and verification code
 * @param {BookingConfirmationProps} props
 */
export default function BookingConfirmation({
  booking,
  onViewBooking,
  onGoHome,
}) {
  // Use verificationCode if available, fallback to pin for backward compatibility
  const displayCode = booking.verificationCode || booking.pin;
  
  const handleShare = async () => {
    try {
      const message = `HushRyd Booking Confirmed!\n\nBooking ID: ${booking.bookingId || booking.id}\nVerification Code: ${displayCode}\nSeats: ${booking.seats}\nTotal: ₹${booking.totalFare}\n\nShare this code with the driver when boarding to start your ride.`;
      
      await Share.share({
        message,
        title: 'HushRyd Booking Confirmation',
      });
    } catch (error) {
      console.error('Share error:', error);
    }
  };

  return (
    <View style={styles.container}>
      {/* Success Icon */}
      <View style={styles.iconContainer}>
        <View style={styles.checkCircle}>
          <Text style={styles.checkMark}>✓</Text>
        </View>
      </View>

      {/* Success Message */}
      <Text style={styles.title}>Booking Confirmed!</Text>
      <Text style={styles.subtitle}>
        Your ride has been successfully booked
      </Text>

      {/* Booking ID */}
      <View style={styles.infoCard}>
        <Text style={styles.infoLabel}>Booking ID</Text>
        <Text style={styles.bookingId}>{booking.bookingId || booking.id}</Text>
      </View>

      {/* Verification Code Display - Requirements 7.2 */}
      <View style={styles.pinCard}>
        <Text style={styles.pinLabel}>Your Verification Code</Text>
        <View style={styles.pinContainer}>
          {displayCode?.split('').map((digit, index) => (
            <View key={index} style={styles.pinDigit}>
              <Text style={styles.pinDigitText}>{digit}</Text>
            </View>
          ))}
        </View>
        <Text style={styles.pinNote}>
          Share this code with the driver when boarding to start your ride
        </Text>
      </View>

      {/* Booking Summary */}
      <View style={styles.summaryCard}>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Seats Booked</Text>
          <Text style={styles.summaryValue}>{booking.seats}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Total Paid</Text>
          <Text style={styles.summaryValueHighlight}>₹{booking.totalFare}</Text>
        </View>
      </View>

      {/* Action Buttons */}
      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.shareButton}
          onPress={handleShare}
          accessibilityLabel="Share booking details"
        >
          <Text style={styles.shareButtonText}>Share Details</Text>
        </TouchableOpacity>

        {onViewBooking && (
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={onViewBooking}
            accessibilityLabel="View booking details"
          >
            <Text style={styles.primaryButtonText}>View Booking</Text>
          </TouchableOpacity>
        )}

        {onGoHome && (
          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={onGoHome}
            accessibilityLabel="Go to home screen"
          >
            <Text style={styles.secondaryButtonText}>Back to Home</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  iconContainer: {
    marginBottom: 24,
  },
  checkCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#28a745',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkMark: {
    fontSize: 40,
    color: '#fff',
    fontWeight: 'bold',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#333',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 24,
    textAlign: 'center',
  },
  infoCard: {
    width: '100%',
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  infoLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  bookingId: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  pinCard: {
    width: '100%',
    backgroundColor: '#007AFF',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
  },
  pinLabel: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 12,
  },
  pinContainer: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  pinDigit: {
    width: 48,
    height: 56,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 4,
  },
  pinDigitText: {
    fontSize: 28,
    fontWeight: '700',
    color: '#fff',
  },
  pinNote: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
  },
  summaryCard: {
    width: '100%',
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#666',
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  summaryValueHighlight: {
    fontSize: 16,
    fontWeight: '700',
    color: '#007AFF',
  },
  actions: {
    width: '100%',
  },
  shareButton: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  shareButtonText: {
    color: '#333',
    fontSize: 16,
    fontWeight: '600',
  },
  primaryButton: {
    backgroundColor: '#007AFF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButton: {
    padding: 16,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: '#666',
    fontSize: 16,
  },
});
