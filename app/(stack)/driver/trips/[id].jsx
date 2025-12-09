/**
 * Trip Details Screen
 * 
 * Displays detailed trip information and allows trip management actions.
 * Requirements: 5.3, 5.4, 5.5
 */

import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
  TextInput,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  getTripById,
  startTrip,
  completeTrip,
  cancelTrip,
} from '../../../../src/services/trip/tripService';
import { PINVerification } from '../../../../src/components/driver';
import { SOSButton } from '../../../../src/components/sos';

/**
 * Get status display info
 * @param {string} status - Trip status
 * @returns {Object} Display info with color and label
 */
const getStatusDisplay = (status) => {
  switch (status) {
    case 'scheduled':
    case 'pending':
      return { color: '#007AFF', label: 'Scheduled', icon: '📅' };
    case 'in_progress':
    case 'started':
      return { color: '#f59e0b', label: 'In Progress', icon: '🚗' };
    case 'completed':
      return { color: '#4caf50', label: 'Completed', icon: '✓' };
    case 'cancelled':
      return { color: '#ef4444', label: 'Cancelled', icon: '✗' };
    default:
      return { color: '#666', label: status, icon: '•' };
  }
};

/**
 * Format date for display
 * @param {string} dateString - ISO date string
 * @returns {string} Formatted date
 */
const formatDate = (dateString) => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};


export default function TripDetailsScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [showPinInput, setShowPinInput] = useState(false);
  const [pin, setPin] = useState('');
  const [showPINVerification, setShowPINVerification] = useState(false);

  /**
   * Fetch trip details
   */
  const fetchTrip = useCallback(async () => {
    try {
      setError('');
      const response = await getTripById(id);
      
      if (response.success) {
        setTrip(response.trip || response.data?.trip);
      } else {
        setError(response.error || 'Failed to load trip details');
      }
    } catch (err) {
      setError(err.message || 'An unexpected error occurred');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [id]);

  useEffect(() => {
    fetchTrip();
  }, [fetchTrip]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    fetchTrip();
  }, [fetchTrip]);

  /**
   * Handle start trip action
   */
  const handleStartTrip = async () => {
    if (!pin || pin.length !== 4) {
      Alert.alert('Invalid PIN', 'Please enter a valid 4-digit PIN');
      return;
    }

    setActionLoading(true);
    try {
      const response = await startTrip(id, pin);
      
      if (response.success) {
        Alert.alert('Success', 'Trip started successfully');
        setShowPinInput(false);
        setPin('');
        fetchTrip();
      } else {
        Alert.alert('Error', response.error || 'Failed to start trip');
      }
    } catch (err) {
      Alert.alert('Error', err.message || 'An unexpected error occurred');
    } finally {
      setActionLoading(false);
    }
  };

  /**
   * Handle complete trip action
   */
  const handleCompleteTrip = () => {
    Alert.alert(
      'Complete Trip',
      'Are you sure you want to mark this trip as completed?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Complete',
          onPress: async () => {
            setActionLoading(true);
            try {
              const response = await completeTrip(id);
              
              if (response.success) {
                Alert.alert('Success', 'Trip completed successfully');
                fetchTrip();
              } else {
                Alert.alert('Error', response.error || 'Failed to complete trip');
              }
            } catch (err) {
              Alert.alert('Error', err.message || 'An unexpected error occurred');
            } finally {
              setActionLoading(false);
            }
          },
        },
      ]
    );
  };

  /**
   * Handle cancel trip action
   */
  const handleCancelTrip = () => {
    Alert.alert(
      'Cancel Trip',
      'Are you sure you want to cancel this trip? This action cannot be undone.',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: async () => {
            setActionLoading(true);
            try {
              const response = await cancelTrip(id, 'Driver cancelled');
              
              if (response.success) {
                Alert.alert('Success', 'Trip cancelled successfully');
                router.back();
              } else {
                Alert.alert('Error', response.error || 'Failed to cancel trip');
              }
            } catch (err) {
              Alert.alert('Error', err.message || 'An unexpected error occurred');
            } finally {
              setActionLoading(false);
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading trip details...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorIcon}>⚠️</Text>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={handleRefresh}>
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!trip) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorIcon}>🔍</Text>
        <Text style={styles.errorText}>Trip not found</Text>
        <TouchableOpacity style={styles.retryButton} onPress={() => router.back()}>
          <Text style={styles.retryButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const statusDisplay = getStatusDisplay(trip.status);
  const canStart = trip.status === 'scheduled' || trip.status === 'pending';
  const canComplete = trip.status === 'in_progress' || trip.status === 'started';
  const canCancel = trip.status === 'scheduled' || trip.status === 'pending';


  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
      }
    >
      {/* Status Card */}
      <View style={styles.statusCard}>
        <View style={styles.statusHeader}>
          <Text style={styles.tripId}>#{trip.tripId || trip._id?.slice(-6)}</Text>
          <View style={[styles.statusBadge, { backgroundColor: statusDisplay.color + '20' }]}>
            <Text style={[styles.statusText, { color: statusDisplay.color }]}>
              {statusDisplay.icon} {statusDisplay.label}
            </Text>
          </View>
        </View>
      </View>

      {/* Route Card */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Route</Text>
        <View style={styles.routeContainer}>
          <View style={styles.locationRow}>
            <View style={styles.locationDot} />
            <View style={styles.locationInfo}>
              <Text style={styles.locationLabel}>Pickup</Text>
              <Text style={styles.locationText}>{trip.source?.address || 'Unknown'}</Text>
            </View>
          </View>
          <View style={styles.routeLine} />
          <View style={styles.locationRow}>
            <View style={[styles.locationDot, styles.destinationDot]} />
            <View style={styles.locationInfo}>
              <Text style={styles.locationLabel}>Drop-off</Text>
              <Text style={styles.locationText}>{trip.destination?.address || 'Unknown'}</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Trip Details Card */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Trip Details</Text>
        <View style={styles.detailsGrid}>
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>Departure</Text>
            <Text style={styles.detailValue}>{formatDate(trip.scheduledAt)}</Text>
          </View>
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>Available Seats</Text>
            <Text style={styles.detailValue}>{trip.availableSeats}</Text>
          </View>
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>Fare per Seat</Text>
            <Text style={styles.detailValue}>₹{trip.farePerSeat}</Text>
          </View>
          {trip.route?.distance && (
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Distance</Text>
              <Text style={styles.detailValue}>{trip.route.distance} km</Text>
            </View>
          )}
          {trip.route?.duration && (
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Est. Duration</Text>
              <Text style={styles.detailValue}>{Math.round(trip.route.duration / 60)} hrs</Text>
            </View>
          )}
        </View>
      </View>

      {/* Bookings Card */}
      {trip.bookings && trip.bookings.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Bookings ({trip.bookings.length})</Text>
          {trip.bookings.map((booking, index) => (
            <View key={booking._id || index} style={styles.bookingItem}>
              <View style={styles.bookingInfo}>
                <Text style={styles.bookingName}>
                  {booking.passenger?.name || 'Passenger'}
                </Text>
                <Text style={styles.bookingSeats}>
                  {booking.seats} seat{booking.seats > 1 ? 's' : ''}
                </Text>
              </View>
              <View style={[
                styles.bookingStatus,
                { backgroundColor: booking.status === 'confirmed' ? '#dcfce7' : '#f3f4f6' }
              ]}>
                <Text style={[
                  styles.bookingStatusText,
                  { color: booking.status === 'confirmed' ? '#16a34a' : '#666' }
                ]}>
                  {booking.status}
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* PIN Input for Starting Trip */}
      {showPinInput && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Enter Passenger PIN</Text>
          <Text style={styles.pinDescription}>
            Ask the passenger for their 4-digit boarding PIN
          </Text>
          <TextInput
            style={styles.pinInput}
            value={pin}
            onChangeText={setPin}
            placeholder="Enter 4-digit PIN"
            keyboardType="numeric"
            maxLength={4}
            accessibilityLabel="Passenger PIN input"
          />
          <View style={styles.pinActions}>
            <TouchableOpacity
              style={styles.cancelPinButton}
              onPress={() => {
                setShowPinInput(false);
                setPin('');
              }}
            >
              <Text style={styles.cancelPinButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.verifyPinButton, actionLoading && styles.buttonDisabled]}
              onPress={handleStartTrip}
              disabled={actionLoading}
            >
              {actionLoading ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.verifyPinButtonText}>Verify & Start</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* PIN Verification Modal for multiple passengers */}
      <PINVerification
        visible={showPINVerification}
        tripId={id}
        bookings={trip?.bookings || []}
        onVerificationComplete={() => {
          setShowPINVerification(false);
          fetchTrip();
        }}
        onClose={() => setShowPINVerification(false)}
      />

      {/* Action Buttons */}
      <View style={styles.actionsContainer}>
        {canStart && !showPinInput && (
          <TouchableOpacity
            style={styles.startButton}
            onPress={() => {
              // Use PINVerification modal if there are multiple bookings
              if (trip?.bookings && trip.bookings.length > 1) {
                setShowPINVerification(true);
              } else {
                setShowPinInput(true);
              }
            }}
            accessibilityLabel="Start trip"
          >
            <Text style={styles.startButtonText}>🚗 Start Trip</Text>
          </TouchableOpacity>
        )}

        {canComplete && (
          <TouchableOpacity
            style={[styles.completeButton, actionLoading && styles.buttonDisabled]}
            onPress={handleCompleteTrip}
            disabled={actionLoading}
            accessibilityLabel="Complete trip"
          >
            {actionLoading ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={styles.completeButtonText}>✓ Complete Trip</Text>
            )}
          </TouchableOpacity>
        )}

        {canCancel && (
          <TouchableOpacity
            style={[styles.cancelButton, actionLoading && styles.buttonDisabled]}
            onPress={handleCancelTrip}
            disabled={actionLoading}
            accessibilityLabel="Cancel trip"
          >
            <Text style={styles.cancelButtonText}>Cancel Trip</Text>
          </TouchableOpacity>
        )}

        {/* SOS Button - always visible for emergency situations */}
        <SOSButton
          tripId={id}
          style={styles.sosButtonContainer}
        />
      </View>
    </ScrollView>
  );
}


const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#666',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    padding: 24,
  },
  errorIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  errorText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  statusCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  statusHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tripId: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  statusText: {
    fontSize: 13,
    fontWeight: '600',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  routeContainer: {
    paddingLeft: 4,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  locationDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#4caf50',
    marginRight: 12,
    marginTop: 4,
  },
  destinationDot: {
    backgroundColor: '#ef4444',
  },
  routeLine: {
    width: 2,
    height: 24,
    backgroundColor: '#e0e0e0',
    marginLeft: 5,
    marginVertical: 4,
  },
  locationInfo: {
    flex: 1,
  },
  locationLabel: {
    fontSize: 12,
    color: '#999',
    marginBottom: 2,
  },
  locationText: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
  },
  detailsGrid: {
    gap: 12,
  },
  detailItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  detailLabel: {
    fontSize: 14,
    color: '#666',
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  bookingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  bookingInfo: {
    flex: 1,
  },
  bookingName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    marginBottom: 2,
  },
  bookingSeats: {
    fontSize: 12,
    color: '#666',
  },
  bookingStatus: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  bookingStatusText: {
    fontSize: 12,
    fontWeight: '500',
    textTransform: 'capitalize',
  },
  pinDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 12,
  },
  pinInput: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 12,
    padding: 14,
    fontSize: 18,
    textAlign: 'center',
    letterSpacing: 8,
    marginBottom: 16,
  },
  pinActions: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelPinButton: {
    flex: 1,
    backgroundColor: '#f0f0f0',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelPinButtonText: {
    color: '#666',
    fontSize: 14,
    fontWeight: '600',
  },
  verifyPinButton: {
    flex: 1,
    backgroundColor: '#007AFF',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  verifyPinButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  actionsContainer: {
    gap: 12,
    marginTop: 8,
  },
  startButton: {
    backgroundColor: '#007AFF',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  startButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  completeButton: {
    backgroundColor: '#4caf50',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  completeButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  cancelButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ef4444',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#ef4444',
    fontSize: 16,
    fontWeight: '600',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  sosButtonContainer: {
    marginTop: 8,
  },
});
