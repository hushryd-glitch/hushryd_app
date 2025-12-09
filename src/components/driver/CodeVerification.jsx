/**
 * CodeVerification Component
 * 
 * Allows drivers to verify passenger verification codes before starting a trip.
 * Validates 4-digit codes against booking records with attempt tracking.
 * Shows error on incorrect code with retry count.
 * 
 * Requirements: 7.4, 7.6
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
import { post, get } from '../../services/api';

/**
 * Validate verification code format
 * @param {string} code - Code to validate
 * @returns {boolean} True if valid 4-digit code
 */
export const validateCodeFormat = (code) => {
  if (!code || typeof code !== 'string') return false;
  return /^\d{4}$/.test(code);
};

/**
 * @typedef {Object} Booking
 * @property {string} _id - Booking ID
 * @property {string} [bookingId] - Human-readable booking ID
 * @property {Object} [passenger] - Passenger info
 * @property {string} [passenger.name] - Passenger name
 * @property {number} seats - Number of seats booked
 * @property {string} status - Booking status
 * @property {boolean} [verified] - Whether code has been verified
 * @property {string} [verificationCode] - Verification code (for display only)
 */

/**
 * @typedef {Object} CodeVerificationProps
 * @property {boolean} visible - Modal visibility
 * @property {string} tripId - Trip ID
 * @property {Booking[]} bookings - List of bookings to verify
 * @property {Function} onVerificationComplete - Called when all codes verified
 * @property {Function} onClose - Called when modal is closed
 */

/**
 * CodeVerification Component
 * @param {CodeVerificationProps} props
 */
export default function CodeVerification({
  visible,
  tripId,
  bookings = [],
  onVerificationComplete,
  onClose,
}) {
  const [verificationStatus, setVerificationStatus] = useState({});
  const [currentBookingId, setCurrentBookingId] = useState(null);
  const [codeInput, setCodeInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [attemptsRemaining, setAttemptsRemaining] = useState(3);
  const codeInputRef = useRef(null);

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
          attemptsRemaining: 3,
          locked: false,
        };
      });
      setVerificationStatus(status);
    }
  }, [bookings]);

  // Focus code input when a booking is selected
  useEffect(() => {
    if (currentBookingId && codeInputRef.current) {
      setTimeout(() => {
        codeInputRef.current?.focus();
      }, 100);
    }
  }, [currentBookingId]);

  const allVerified = Object.keys(verificationStatus).length > 0 &&
    Object.values(verificationStatus).every((s) => s.verified);

  const verifiedCount = Object.values(verificationStatus).filter((s) => s.verified).length;
  const totalCount = Object.keys(verificationStatus).length;

  /**
   * Handle verification code validation for current booking
   */
  const handleVerifyCode = async () => {
    if (!currentBookingId) {
      setError('Please select a passenger to verify');
      return;
    }

    if (!validateCodeFormat(codeInput)) {
      setError('Please enter a valid 4-digit verification code');
      return;
    }

    // Check if booking is locked
    const currentStatus = verificationStatus[currentBookingId];
    if (currentStatus?.locked) {
      setError('Maximum attempts exceeded. Please contact support.');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await post(`/bookings/${currentBookingId}/verify-code`, {
        code: codeInput,
      });

      if (response.success) {
        // Update verification status
        setVerificationStatus((prev) => ({
          ...prev,
          [currentBookingId]: { 
            ...prev[currentBookingId], 
            verified: true,
            attemptsRemaining: 3,
          },
        }));

        setSuccess('Verification code verified successfully! Ride started.');
        setCodeInput('');
        setCurrentBookingId(null);
        setAttemptsRemaining(3);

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
        // Handle failed verification
        const remaining = response.attemptsRemaining ?? (attemptsRemaining - 1);
        const isLocked = response.code === 'MAX_ATTEMPTS_EXCEEDED' || remaining <= 0;
        
        setAttemptsRemaining(remaining);
        setVerificationStatus((prev) => ({
          ...prev,
          [currentBookingId]: { 
            ...prev[currentBookingId], 
            attemptsRemaining: remaining,
            locked: isLocked,
          },
        }));

        if (isLocked) {
          setError('Maximum attempts exceeded. Please contact support.');
        } else {
          setError(`Incorrect code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`);
        }
      }
    } catch (err) {
      // Handle error response
      const remaining = err.attemptsRemaining ?? (attemptsRemaining - 1);
      const isLocked = err.code === 'MAX_ATTEMPTS_EXCEEDED' || remaining <= 0;
      
      setAttemptsRemaining(remaining);
      
      if (isLocked) {
        setVerificationStatus((prev) => ({
          ...prev,
          [currentBookingId]: { 
            ...prev[currentBookingId], 
            locked: true,
            attemptsRemaining: 0,
          },
        }));
        setError('Maximum attempts exceeded. Please contact support.');
      } else {
        setError(err.message || `Incorrect code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`);
      }
    } finally {
      setLoading(false);
    }
  };

  /**
   * Handle code input change - only allow digits
   */
  const handleCodeChange = (text) => {
    const digitsOnly = text.replace(/\D/g, '').slice(0, 4);
    setCodeInput(digitsOnly);
  };

  /**
   * Select a booking for code verification
   */
  const selectBooking = async (bookingId) => {
    setCurrentBookingId(bookingId);
    setCodeInput('');
    setError('');
    setSuccess('');
    
    // Fetch current attempt count
    try {
      const response = await get(`/bookings/${bookingId}/verification-attempts`);
      if (response.success) {
        setAttemptsRemaining(response.attemptsRemaining);
        if (response.locked) {
          setVerificationStatus((prev) => ({
            ...prev,
            [bookingId]: { ...prev[bookingId], locked: true, attemptsRemaining: 0 },
          }));
        }
      }
    } catch (err) {
      // Default to 3 attempts if fetch fails
      setAttemptsRemaining(3);
    }
  };

  /**
   * Cancel current code entry
   */
  const cancelCodeEntry = () => {
    setCurrentBookingId(null);
    setCodeInput('');
    setError('');
    setAttemptsRemaining(3);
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
              <Text style={styles.subtitle}>Enter each passenger's verification code</Text>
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
                    status.locked && styles.passengerCardLocked,
                    currentBookingId === bookingId && styles.passengerCardActive,
                  ]}
                >
                  <View style={styles.passengerInfo}>
                    <View
                      style={[
                        styles.avatar,
                        status.verified && styles.avatarVerified,
                        status.locked && styles.avatarLocked,
                      ]}
                    >
                      {status.verified ? (
                        <Text style={styles.avatarCheckmark}>✓</Text>
                      ) : status.locked ? (
                        <Text style={styles.avatarLock}>🔒</Text>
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
                  ) : status.locked ? (
                    <View style={styles.lockedBadge}>
                      <Text style={styles.lockedBadgeText}>Locked</Text>
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={styles.verifyButton}
                      onPress={() => selectBooking(bookingId)}
                      accessibilityLabel={`Verify code for ${status.passengerName}`}
                    >
                      <Text style={styles.verifyButtonText}>Verify Code</Text>
                    </TouchableOpacity>
                  )}

                  {/* Code Input for selected booking */}
                  {currentBookingId === bookingId && !status.verified && !status.locked && (
                    <View style={styles.codeInputContainer}>
                      <Text style={styles.codeLabel}>Enter 4-digit verification code</Text>
                      <TextInput
                        ref={codeInputRef}
                        style={styles.codeInput}
                        value={codeInput}
                        onChangeText={handleCodeChange}
                        placeholder="••••"
                        keyboardType="numeric"
                        maxLength={4}
                        secureTextEntry={false}
                        accessibilityLabel="Verification code input"
                      />
                      <View style={styles.attemptsContainer}>
                        <Text style={[
                          styles.attemptsText,
                          attemptsRemaining <= 1 && styles.attemptsTextWarning
                        ]}>
                          {attemptsRemaining} attempt{attemptsRemaining === 1 ? '' : 's'} remaining
                        </Text>
                      </View>
                      <View style={styles.codeActions}>
                        <TouchableOpacity
                          style={styles.cancelCodeButton}
                          onPress={cancelCodeEntry}
                        >
                          <Text style={styles.cancelCodeButtonText}>Cancel</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[
                            styles.submitCodeButton,
                            (!validateCodeFormat(codeInput) || loading) &&
                              styles.buttonDisabled,
                          ]}
                          onPress={handleVerifyCode}
                          disabled={!validateCodeFormat(codeInput) || loading}
                        >
                          {loading ? (
                            <ActivityIndicator size="small" color="#fff" />
                          ) : (
                            <Text style={styles.submitCodeButtonText}>✓</Text>
                          )}
                        </TouchableOpacity>
                      </View>
                      <Text style={styles.codeHint}>
                        Ask the passenger for their verification code from the booking confirmation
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
              onPress={() => onVerificationComplete?.()}
              disabled={!allVerified || loading}
              accessibilityLabel="Continue"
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
                  {allVerified ? 'Continue' : 'Verify All Passengers First'}
                </Text>
              )}
            </TouchableOpacity>
            {!allVerified && (
              <Text style={styles.footerHint}>
                All passengers must be verified before continuing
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
    marginBottom: 12,
  },
  passengerCardVerified: {
    borderColor: '#bbf7d0',
    backgroundColor: '#f0fdf4',
  },
  passengerCardLocked: {
    borderColor: '#fecaca',
    backgroundColor: '#fef2f2',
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
  avatarLocked: {
    backgroundColor: '#dc2626',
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
  avatarLock: {
    fontSize: 18,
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
  lockedBadge: {
    backgroundColor: '#fecaca',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  lockedBadgeText: {
    color: '#dc2626',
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
  codeInputContainer: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  codeLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    marginBottom: 8,
  },
  codeInput: {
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
  attemptsContainer: {
    marginTop: 8,
    alignItems: 'center',
  },
  attemptsText: {
    fontSize: 12,
    color: '#666',
  },
  attemptsTextWarning: {
    color: '#dc2626',
    fontWeight: '600',
  },
  codeActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
  },
  cancelCodeButton: {
    flex: 1,
    backgroundColor: '#f3f4f6',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelCodeButtonText: {
    color: '#666',
    fontSize: 14,
    fontWeight: '600',
  },
  submitCodeButton: {
    width: 56,
    backgroundColor: '#22c55e',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitCodeButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  codeHint: {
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
