/**
 * PINVerification Component
 * 
 * Allows drivers to verify passenger PINs before starting a trip.
 * Validates 4-digit numeric PINs against booking records.
 * 
 * Requirements: 5.4
 */

import { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  ScrollView,
  Alert,
} from 'react-native';
import { post } from '../../services/api';
import { validatePINFormat, validatePIN } from '../../services/trip/pinUtils';

// Re-export for backward compatibility
export { validatePINFormat, validatePIN };

/**
 * @typedef {Object} Booking
 * @property {string} _id - Booking ID
 * @property {string} [bookingId] - Human-readable booking ID
 * @property {Object} [passenger] - Passenger info
 * @property {string} [passenger.name] - Passenger name
 * @property {number} seats - Number of seats booked
 * @property {string} status - Booking status
 * @property {boolean} [verified] - Whether PIN has been verified
 * @property {string} [pin] - Booking PIN (for local validation)
 */

/**
 * @typedef {Object} PINVerificationProps
 * @property {boolean} visible - Modal visibility
 * @property {string} tripId - Trip ID
 * @property {Booking[]} bookings - List of bookings to verify
 * @property {Function} onVerificationComplete - Called when all PINs verified
 * @property {Function} onClose - Called when modal is closed
 */

/**
 * PINVerification Component
 * @param {PINVerificationProps} props
 */
export default function PINVerification({
  visible,
  tripId,
  bookings = [],
  onVerificationComplete,
  onClose,
}) {
  const [verificationStatus, setVerificationStatus] = useState({});
  const [currentBookingId, setCurrentBookingId] = useState(null);
  const [pinInput, setPinInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const pinInputRef = useRef(null);

  // Initialize verification status from bookings
  useEffect(() => {
    if (bookings.length > 0) {
      const status = {};
      bookings.forEach((booking) => {
        const id = booking._id || booking.bookingId;
        status[id] = {
          verified: booking.verified || booking.verifiedAt ? true : false,
          passengerName: booking.passenger?.name || booking.passengerName || 'Passenger',
          seats: booking.seats || 1,
        };
      });
      setVerificationStatus(status);
    }
  }, [bookings]);

  // Focus PIN input when a booking is selected
  useEffect(() => {
    if (currentBookingId && pinInputRef.current) {
      setTimeout(() => {
        pinInputRef.current?.focus();
      }, 100);
    }
  }, [currentBookingId]);

  const allVerified = Object.keys(verificationStatus).length > 0 &&
    Object.values(verificationStatus).every((s) => s.verified);

  const verifiedCount = Object.values(verificationStatus).filter((s) => s.verified).length;
  const totalCount = Object.keys(verificationStatus).length;

  /**
   * Handle PIN verification for current booking
   */
  const handleVerifyPIN = async () => {
    if (!currentBookingId) {
      setError('Please select a passenger to verify');
      return;
    }

    if (!validatePINFormat(pinInput)) {
      setError('Please enter a valid 4-digit PIN');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await post(`/bookings/${currentBookingId}/verify-pin`, {
        pin: pinInput,
      });

      if (response.success) {
        // Update verification status
        setVerificationStatus((prev) => ({
          ...prev,
          [currentBookingId]: { ...prev[currentBookingId], verified: true },
        }));

        setSuccess('PIN verified successfully!');
        setPinInput('');
        setCurrentBookingId(null);

        // Check if all passengers are now verified
        const updatedStatus = {
          ...verificationStatus,
          [currentBookingId]: { ...verificationStatus[currentBookingId], verified: true },
        };
        
        if (Object.values(updatedStatus).every((s) => s.verified)) {
          setTimeout(() => {
            onVerificationComplete?.();
          }, 1000);
        }
      } else {
        setError(response.error || 'Invalid PIN. Please try again.');
      }
    } catch (err) {
      setError(err.message || 'Failed to verify PIN. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  /**
   * Handle start trip after all verifications
   */
  const handleStartTrip = async () => {
    if (!allVerified) {
      setError('All passengers must be verified before starting the trip');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await post(`/trips/${tripId}/start`);

      if (response.success) {
        Alert.alert('Success', 'Trip started successfully!', [
          { text: 'OK', onPress: () => onVerificationComplete?.() },
        ]);
      } else {
        setError(response.error || 'Failed to start trip');
      }
    } catch (err) {
      setError(err.message || 'Failed to start trip. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  /**
   * Handle PIN input change - only allow digits
   */
  const handlePinChange = (text) => {
    const digitsOnly = text.replace(/\D/g, '').slice(0, 4);
    setPinInput(digitsOnly);
  };

  /**
   * Select a booking for PIN verification
   */
  const selectBooking = (bookingId) => {
    setCurrentBookingId(bookingId);
    setPinInput('');
    setError('');
    setSuccess('');
  };

  /**
   * Cancel current PIN entry
   */
  const cancelPinEntry = () => {
    setCurrentBookingId(null);
    setPinInput('');
    setError('');
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Verify Passengers</Text>
              <Text style={styles.subtitle}>Enter each passenger's 4-digit PIN</Text>
            </View>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={onClose}
              accessibilityLabel="Close verification"
            >
              <Text style={styles.closeButtonText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Status Messages */}
            {error ? (
              <View style={styles.errorBanner}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            {success ? (
              <View style={styles.successBanner}>
                <Text style={styles.successText}>{success}</Text>
              </View>
            ) : null}

            {/* Passenger List */}
            <View style={styles.passengerList}>
              {Object.entries(verificationStatus).map(([bookingId, status]) => (
                <View
                  key={bookingId}
                  style={[
                    styles.passengerCard,
                    status.verified && styles.passengerCardVerified,
                    currentBookingId === bookingId && styles.passengerCardActive,
                  ]}
                >
                  <View style={styles.passengerInfo}>
                    <View
                      style={[
                        styles.avatar,
                        status.verified && styles.avatarVerified,
                      ]}
                    >
                      {status.verified ? (
                        <Text style={styles.avatarCheckmark}>✓</Text>
                      ) : (
                        <Text style={styles.avatarInitial}>
                          {status.passengerName.charAt(0).toUpperCase()}
                        </Text>
                      )}
                    </View>
                    <View style={styles.passengerDetails}>
                      <Text style={styles.passengerName}>{status.passengerName}</Text>
                      <Text style={styles.passengerSeats}>
                        {status.seats} seat{status.seats > 1 ? 's' : ''}
                      </Text>
                    </View>
                  </View>

                  {status.verified ? (
                    <View style={styles.verifiedBadge}>
                      <Text style={styles.verifiedBadgeText}>Verified</Text>
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={styles.verifyButton}
                      onPress={() => selectBooking(bookingId)}
                      accessibilityLabel={`Verify PIN for ${status.passengerName}`}
                    >
                      <Text style={styles.verifyButtonText}>Verify PIN</Text>
                    </TouchableOpacity>
                  )}

                  {/* PIN Input for selected booking */}
                  {currentBookingId === bookingId && !status.verified && (
                    <View style={styles.pinInputContainer}>
                      <Text style={styles.pinLabel}>Enter 4-digit PIN</Text>
                      <TextInput
                        ref={pinInputRef}
                        style={styles.pinInput}
                        value={pinInput}
                        onChangeText={handlePinChange}
                        placeholder="••••"
                        keyboardType="numeric"
                        maxLength={4}
                        secureTextEntry={false}
                        accessibilityLabel="PIN input"
                      />
                      <View style={styles.pinActions}>
                        <TouchableOpacity
                          style={styles.cancelPinButton}
                          onPress={cancelPinEntry}
                        >
                          <Text style={styles.cancelPinButtonText}>Cancel</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[
                            styles.submitPinButton,
                            (!validatePINFormat(pinInput) || loading) &&
                              styles.buttonDisabled,
                          ]}
                          onPress={handleVerifyPIN}
                          disabled={!validatePINFormat(pinInput) || loading}
                        >
                          {loading ? (
                            <ActivityIndicator size="small" color="#fff" />
                          ) : (
                            <Text style={styles.submitPinButtonText}>✓</Text>
                          )}
                        </TouchableOpacity>
                      </View>
                      <Text style={styles.pinHint}>
                        Ask the passenger for their booking PIN
                      </Text>
                    </View>
                  )}
                </View>
              ))}
            </View>

            {/* Progress Bar */}
            <View style={styles.progressContainer}>
              <View style={styles.progressHeader}>
                <Text style={styles.progressLabel}>Verification Progress</Text>
                <Text style={styles.progressCount}>
                  {verifiedCount} / {totalCount}
                </Text>
              </View>
              <View style={styles.progressBar}>
                <View
                  style={[
                    styles.progressFill,
                    { width: totalCount > 0 ? `${(verifiedCount / totalCount) * 100}%` : '0%' },
                  ]}
                />
              </View>
            </View>
          </ScrollView>

          {/* Footer */}
          <View style={styles.footer}>
            <TouchableOpacity
              style={[
                styles.startTripButton,
                !allVerified && styles.startTripButtonDisabled,
              ]}
              onPress={handleStartTrip}
              disabled={!allVerified || loading}
              accessibilityLabel="Start trip"
            >
              {loading ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text
                  style={[
                    styles.startTripButtonText,
                    !allVerified && styles.startTripButtonTextDisabled,
                  ]}
                >
                  {allVerified ? 'Start Trip' : 'Verify All Passengers First'}
                </Text>
              )}
            </TouchableOpacity>
            {!allVerified && (
              <Text style={styles.footerHint}>
                All passengers must be verified before starting the trip
              </Text>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}


const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 16,
    color: '#666',
  },
  content: {
    padding: 20,
  },
  errorBanner: {
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  errorText: {
    color: '#dc2626',
    fontSize: 14,
  },
  successBanner: {
    backgroundColor: '#f0fdf4',
    borderWidth: 1,
    borderColor: '#bbf7d0',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  successText: {
    color: '#16a34a',
    fontSize: 14,
  },
  passengerList: {
    gap: 12,
  },
  passengerCard: {
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#e5e7eb',
    borderRadius: 16,
    padding: 16,
  },
  passengerCardVerified: {
    borderColor: '#bbf7d0',
    backgroundColor: '#f0fdf4',
  },
  passengerCardActive: {
    borderColor: '#c4b5fd',
    backgroundColor: '#f5f3ff',
  },
  passengerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#e5e7eb',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarVerified: {
    backgroundColor: '#22c55e',
  },
  avatarInitial: {
    fontSize: 18,
    fontWeight: '600',
    color: '#666',
  },
  avatarCheckmark: {
    fontSize: 20,
    color: '#fff',
  },
  passengerDetails: {
    flex: 1,
  },
  passengerName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },
  passengerSeats: {
    fontSize: 13,
    color: '#666',
    marginTop: 2,
  },
  verifiedBadge: {
    backgroundColor: '#dcfce7',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  verifiedBadgeText: {
    color: '#16a34a',
    fontSize: 13,
    fontWeight: '500',
  },
  verifyButton: {
    backgroundColor: '#7c3aed',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
  },
  verifyButtonText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
  pinInputContainer: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  pinLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    marginBottom: 8,
  },
  pinInput: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 12,
    padding: 14,
    fontSize: 24,
    textAlign: 'center',
    letterSpacing: 12,
    fontFamily: 'monospace',
    backgroundColor: '#fff',
  },
  pinActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
  },
  cancelPinButton: {
    flex: 1,
    backgroundColor: '#f3f4f6',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelPinButtonText: {
    color: '#666',
    fontSize: 14,
    fontWeight: '600',
  },
  submitPinButton: {
    width: 56,
    backgroundColor: '#22c55e',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitPinButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  pinHint: {
    fontSize: 12,
    color: '#9ca3af',
    marginTop: 8,
    textAlign: 'center',
  },
  progressContainer: {
    marginTop: 20,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  progressLabel: {
    fontSize: 14,
    color: '#666',
  },
  progressCount: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  progressBar: {
    height: 8,
    backgroundColor: '#e5e7eb',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#22c55e',
    borderRadius: 4,
  },
  footer: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    backgroundColor: '#f9fafb',
  },
  startTripButton: {
    backgroundColor: '#22c55e',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  startTripButtonDisabled: {
    backgroundColor: '#d1d5db',
  },
  startTripButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  startTripButtonTextDisabled: {
    color: '#9ca3af',
  },
  footerHint: {
    fontSize: 12,
    color: '#9ca3af',
    textAlign: 'center',
    marginTop: 8,
  },
});
