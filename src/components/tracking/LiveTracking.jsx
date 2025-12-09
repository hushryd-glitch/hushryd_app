/**
 * LiveTracking Component
 * 
 * Provides live tracking functionality with polling for location updates.
 * Displays vehicle location, ETA, distance remaining, and trip details.
 * Requirements: 6.1, 6.2, 6.5
 */

import React, { useEffect, useState, useCallback, useRef } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  ActivityIndicator,
  Alert,
  ScrollView,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import TrackingMap from './TrackingMap';
import { getTrackingData, calculateETA } from '../../services/location/locationService';
import { getBookingById } from '../../services/booking/bookingService';
import { isDemoMode } from '../../services/demo/demoConfig';
import { SOSButton } from '../sos';

// Polling interval in milliseconds (10 seconds for production, 5 seconds for demo mode)
const POLLING_INTERVAL = 10000;
const DEMO_POLLING_INTERVAL = 5000;

/**
 * @typedef {Object} TrackingState
 * @property {Object|null} vehicleLocation - Current vehicle location
 * @property {Object|null} pickupLocation - Pickup point
 * @property {Object|null} dropLocation - Drop-off point
 * @property {string|null} eta - Estimated time of arrival
 * @property {number|null} etaMinutes - ETA in minutes
 * @property {number|null} distanceRemaining - Distance remaining in km
 * @property {string|null} lastUpdate - Last update timestamp
 * @property {string|null} tripStatus - Current trip status
 */

/**
 * LiveTracking Component
 * @param {Object} props
 * @param {string} props.bookingId - Booking ID to track
 * @param {Function} [props.onTripComplete] - Callback when trip completes
 * @param {Function} [props.onError] - Callback on error
 */
const LiveTracking = ({ bookingId, onTripComplete, onError }) => {
  const router = useRouter();
  const pollingRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [booking, setBooking] = useState(null);

  const [trackingData, setTrackingData] = useState({
    vehicleLocation: null,
    pickupLocation: null,
    dropLocation: null,
    eta: null,
    etaMinutes: null,
    distanceRemaining: null,
    lastUpdate: null,
    tripStatus: null,
  });

  /**
   * Fetch booking details
   */
  const fetchBookingDetails = useCallback(async () => {
    try {
      const response = await getBookingById(bookingId);
      if (response.success && response.booking) {
        setBooking(response.booking);
        
        // Set pickup and drop locations from booking
        if (response.booking.pickupPoint?.coordinates) {
          setTrackingData(prev => ({
            ...prev,
            pickupLocation: response.booking.pickupPoint.coordinates,
          }));
        }
        if (response.booking.dropPoint?.coordinates) {
          setTrackingData(prev => ({
            ...prev,
            dropLocation: response.booking.dropPoint.coordinates,
          }));
        }
        
        return response.booking;
      } else {
        throw new Error(response.error || 'Failed to fetch booking details');
      }
    } catch (err) {
      console.error('Error fetching booking:', err);
      throw err;
    }
  }, [bookingId]);

  /**
   * Fetch tracking data from server
   * Requirements: 6.1, 6.2
   */
  const fetchTrackingData = useCallback(async () => {
    try {
      const response = await getTrackingData(bookingId);
      
      if (response) {
        const newTrackingData = {
          vehicleLocation: response.location || null,
          pickupLocation: trackingData.pickupLocation,
          dropLocation: trackingData.dropLocation,
          eta: response.eta || null,
          etaMinutes: response.etaMinutes || null,
          distanceRemaining: response.distanceRemaining || null,
          lastUpdate: response.lastUpdate || new Date().toISOString(),
          tripStatus: response.tripStatus || null,
        };

        // Calculate ETA if we have vehicle location and drop location
        if (response.location && trackingData.dropLocation && !response.eta) {
          const calculated = calculateETA(response.location, trackingData.dropLocation);
          newTrackingData.eta = calculated.eta;
          newTrackingData.etaMinutes = calculated.etaMinutes;
          newTrackingData.distanceRemaining = calculated.distanceRemaining;
        }

        setTrackingData(prev => ({
          ...prev,
          ...newTrackingData,
        }));

        // Check if trip is completed
        if (response.tripStatus === 'completed') {
          stopPolling();
          onTripComplete?.();
        }

        setError(null);
        return newTrackingData;
      }
      
      return null;
    } catch (err) {
      console.error('Error fetching tracking data:', err);
      setError('Unable to fetch tracking data. Please try again.');
      onError?.(err);
      return null;
    }
  }, [bookingId, trackingData.pickupLocation, trackingData.dropLocation, onTripComplete, onError]);

  /**
   * Start polling for location updates
   * Requirements: 6.1 - Update every 10 seconds (5 seconds in demo mode per 7.2)
   */
  const startPolling = useCallback(async () => {
    if (pollingRef.current) {
      clearInterval(pollingRef.current);
    }

    // Initial fetch
    fetchTrackingData();

    // Use shorter interval in demo mode (5 seconds as per requirement 7.2)
    const demoEnabled = await isDemoMode();
    const interval = demoEnabled ? DEMO_POLLING_INTERVAL : POLLING_INTERVAL;

    // Set up polling interval
    pollingRef.current = setInterval(() => {
      fetchTrackingData();
    }, interval);
  }, [fetchTrackingData]);

  /**
   * Stop polling for location updates
   * Requirements: 6.5
   */
  const stopPolling = useCallback(() => {
    if (pollingRef.current) {
      clearInterval(pollingRef.current);
      pollingRef.current = null;
    }
  }, []);

  /**
   * Handle manual refresh
   */
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchTrackingData();
    setRefreshing(false);
  }, [fetchTrackingData]);

  /**
   * Initialize tracking
   */
  useEffect(() => {
    const initialize = async () => {
      setLoading(true);
      setError(null);

      try {
        // Fetch booking details first
        const bookingData = await fetchBookingDetails();
        
        // Start polling for tracking data
        if (bookingData) {
          startPolling();
        }
      } catch (err) {
        setError(err.message || 'Failed to initialize tracking');
        onError?.(err);
      } finally {
        setLoading(false);
      }
    };

    if (bookingId) {
      initialize();
    }

    // Cleanup on unmount
    return () => {
      stopPolling();
    };
  }, [bookingId, fetchBookingDetails, startPolling, stopPolling, onError]);


  /**
   * Handle SOS triggered callback
   */
  const handleSOSTriggered = useCallback((response) => {
    console.log('SOS triggered:', response.alertId);
  }, []);

  /**
   * Handle SOS error callback
   */
  const handleSOSError = useCallback((error) => {
    console.error('SOS error:', error);
  }, []);

  /**
   * Handle call driver
   */
  const handleCallDriver = useCallback(() => {
    if (booking?.trip?.driver?.phone) {
      // In a real app, use Linking to make a phone call
      Alert.alert('Call Driver', `Calling ${booking.trip.driver.name}...`);
    } else {
      Alert.alert('Unable to Call', 'Driver contact information is not available.');
    }
  }, [booking]);

  /**
   * Render booking info section
   */
  const renderBookingInfo = () => {
    if (!booking) return null;

    return (
      <View style={styles.bookingInfo}>
        <View style={styles.bookingHeader}>
          <Text style={styles.bookingTitle}>Booking Details</Text>
          <View style={[
            styles.statusBadge,
            booking.status === 'confirmed' && styles.statusConfirmed,
            booking.status === 'completed' && styles.statusCompleted,
          ]}>
            <Text style={styles.statusText}>
              {booking.status?.charAt(0).toUpperCase() + booking.status?.slice(1)}
            </Text>
          </View>
        </View>

        {/* Trip Info */}
        {booking.trip && (
          <View style={styles.tripInfo}>
            <View style={styles.routeInfo}>
              <View style={styles.locationRow}>
                <View style={styles.locationDot} />
                <Text style={styles.locationText} numberOfLines={1}>
                  {booking.pickupPoint?.address || 'Pickup Point'}
                </Text>
              </View>
              <View style={styles.routeLine} />
              <View style={styles.locationRow}>
                <View style={[styles.locationDot, styles.dropDot]} />
                <Text style={styles.locationText} numberOfLines={1}>
                  {booking.dropPoint?.address || 'Drop Point'}
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Driver Info */}
        {booking.trip?.driver && (
          <View style={styles.driverInfo}>
            <View style={styles.driverAvatar}>
              <Text style={styles.driverInitial}>
                {booking.trip.driver.name?.charAt(0) || 'D'}
              </Text>
            </View>
            <View style={styles.driverDetails}>
              <Text style={styles.driverName}>{booking.trip.driver.name}</Text>
              {booking.trip.vehicle && (
                <Text style={styles.vehicleInfo}>
                  {booking.trip.vehicle.make} {booking.trip.vehicle.model} • {booking.trip.vehicle.plateNumber}
                </Text>
              )}
            </View>
            <TouchableOpacity 
              style={styles.callButton}
              onPress={handleCallDriver}
              accessibilityLabel="Call driver"
            >
              <Text style={styles.callButtonText}>📞</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* PIN Display */}
        {booking.pin && (
          <View style={styles.pinContainer}>
            <Text style={styles.pinLabel}>Your Boarding PIN</Text>
            <Text style={styles.pinValue}>{booking.pin}</Text>
            <Text style={styles.pinHint}>Share this PIN with the driver when boarding</Text>
          </View>
        )}
      </View>
    );
  };

  /**
   * Render action buttons
   */
  const renderActions = () => {
    return (
      <View style={styles.actions}>
        <SOSButton
          tripId={booking?.tripId}
          bookingId={bookingId}
          onSOSTriggered={handleSOSTriggered}
          onError={handleSOSError}
        />
      </View>
    );
  };

  // Loading state
  if (loading && !booking) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4F46E5" />
          <Text style={styles.loadingText}>Loading tracking data...</Text>
        </View>
      </View>
    );
  }

  // Error state
  if (error && !booking) {
    return (
      <View style={styles.container}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorIcon}>⚠️</Text>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity 
            style={styles.retryButton}
            onPress={handleRefresh}
          >
            <Text style={styles.retryButtonText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Map Section */}
      <View style={styles.mapContainer}>
        <TrackingMap
          trackingData={trackingData}
          loading={refreshing}
          error={error}
          onRefresh={handleRefresh}
        />
      </View>

      {/* Bottom Sheet with Booking Info */}
      <ScrollView 
        style={styles.bottomSheet}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={['#4F46E5']}
          />
        }
      >
        {renderBookingInfo()}
        {renderActions()}
      </ScrollView>
    </View>
  );
};


const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  mapContainer: {
    flex: 1,
    minHeight: 300,
  },
  bottomSheet: {
    maxHeight: '50%',
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 10,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#6B7280',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#F3F4F6',
  },
  errorIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  errorText: {
    fontSize: 16,
    color: '#EF4444',
    textAlign: 'center',
    marginBottom: 16,
  },
  retryButton: {
    backgroundColor: '#4F46E5',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  bookingInfo: {
    padding: 20,
  },
  bookingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  bookingTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
  },
  statusConfirmed: {
    backgroundColor: '#DBEAFE',
  },
  statusCompleted: {
    backgroundColor: '#D1FAE5',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
  },
  tripInfo: {
    marginBottom: 16,
  },
  routeInfo: {
    paddingLeft: 8,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  locationDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#10B981',
    marginRight: 12,
  },
  dropDot: {
    backgroundColor: '#EF4444',
  },
  routeLine: {
    width: 2,
    height: 20,
    backgroundColor: '#E5E7EB',
    marginLeft: 5,
  },
  locationText: {
    flex: 1,
    fontSize: 14,
    color: '#374151',
  },
  driverInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    marginBottom: 16,
  },
  driverAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#4F46E5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  driverInitial: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  driverDetails: {
    flex: 1,
  },
  driverName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  vehicleInfo: {
    fontSize: 12,
    color: '#6B7280',
  },
  callButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#10B981',
    justifyContent: 'center',
    alignItems: 'center',
  },
  callButtonText: {
    fontSize: 20,
  },
  pinContainer: {
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#EEF2FF',
    borderRadius: 12,
    marginBottom: 16,
  },
  pinLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  pinValue: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#4F46E5',
    letterSpacing: 8,
    marginBottom: 8,
  },
  pinHint: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
  actions: {
    padding: 20,
    paddingTop: 0,
  },
});

export default LiveTracking;