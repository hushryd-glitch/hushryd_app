/**
 * Track Trip Screen
 * 
 * Displays live tracking for a booking with driver location,
 * ETA, and trip progress.
 * Requirements: 4.1, 4.2, 7.1, 7.2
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
  Linking,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing, borderRadius } from '../../../src/theme';
import { get, post } from '../../../src/services/api';
import SOSButton from '../../../src/components/sos/SOSButton';

/**
 * Progress bar component
 */
const ProgressBar = ({ progress }) => (
  <View style={styles.progressContainer}>
    <View style={styles.progressBar}>
      <View style={[styles.progressFill, { width: `${progress}%` }]} />
    </View>
    <Text style={styles.progressText}>{progress}% complete</Text>
  </View>
);

/**
 * Driver info card component
 */
const DriverCard = ({ driver, vehicle, onCall }) => (
  <View style={styles.driverCard}>
    <View style={styles.driverInfo}>
      <View style={styles.driverAvatar}>
        <Text style={styles.driverInitial}>
          {driver?.name?.charAt(0)?.toUpperCase() || 'D'}
        </Text>
      </View>
      <View style={styles.driverDetails}>
        <Text style={styles.driverName}>{driver?.name || 'Driver'}</Text>
        <View style={styles.ratingContainer}>
          <Ionicons name="star" size={14} color="#fbbf24" />
          <Text style={styles.ratingText}>{driver?.rating?.toFixed(1) || '4.5'}</Text>
        </View>
      </View>
    </View>
    {vehicle && (
      <View style={styles.vehicleInfo}>
        <Text style={styles.vehicleText}>
          {vehicle.color} {vehicle.make} {vehicle.model}
        </Text>
        {vehicle.licensePlate && (
          <Text style={styles.licensePlate}>{vehicle.licensePlate}</Text>
        )}
      </View>
    )}
    <TouchableOpacity style={styles.callButton} onPress={onCall}>
      <Ionicons name="call" size={20} color="#fff" />
      <Text style={styles.callButtonText}>Call Driver</Text>
    </TouchableOpacity>
  </View>
);

/**
 * Location info component
 */
const LocationInfo = ({ pickup, dropoff }) => (
  <View style={styles.locationCard}>
    <View style={styles.locationRow}>
      <View style={styles.locationDot} />
      <View style={styles.locationDetails}>
        <Text style={styles.locationLabel}>Pickup</Text>
        <Text style={styles.locationAddress}>{pickup?.address || pickup?.city || 'Pickup location'}</Text>
      </View>
    </View>
    <View style={styles.locationLine} />
    <View style={styles.locationRow}>
      <View style={[styles.locationDot, styles.locationDotDest]} />
      <View style={styles.locationDetails}>
        <Text style={styles.locationLabel}>Drop-off</Text>
        <Text style={styles.locationAddress}>{dropoff?.address || dropoff?.city || 'Drop location'}</Text>
      </View>
    </View>
  </View>
);

/**
 * ETA card component
 */
const ETACard = ({ eta, status }) => {
  const getStatusColor = () => {
    switch (status) {
      case 'active': return colors.success;
      case 'waiting': return colors.warning;
      default: return colors.textSecondary;
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'active': return 'Trip in progress';
      case 'waiting': return 'Waiting to start';
      case 'completed': return 'Trip completed';
      default: return 'Unknown status';
    }
  };

  return (
    <View style={styles.etaCard}>
      <View style={styles.etaMain}>
        <Text style={styles.etaLabel}>Estimated arrival</Text>
        <Text style={styles.etaTime}>
          {eta?.minutes ? `${eta.minutes} min` : '--'}
        </Text>
        {eta?.distance && (
          <Text style={styles.etaDistance}>{eta.distance} km remaining</Text>
        )}
      </View>
      <View style={[styles.statusBadge, { backgroundColor: getStatusColor() }]}>
        <Text style={styles.statusText}>{getStatusText()}</Text>
      </View>
    </View>
  );
};

export default function TrackTripScreen() {
  const { bookingId } = useLocalSearchParams();
  const router = useRouter();
  
  const [tracking, setTracking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  /**
   * Fetch tracking data
   */
  const fetchTracking = useCallback(async () => {
    try {
      const response = await get(`/api/bookings/${bookingId}/tracking`);
      
      if (response.success && response.data) {
        setTracking(response.data);
        setError(null);
      } else {
        setError(response.error || 'Failed to load tracking data');
      }
    } catch (err) {
      console.error('Error fetching tracking:', err);
      setError('Unable to load tracking information');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [bookingId]);

  // Initial fetch
  useEffect(() => {
    fetchTracking();
  }, [fetchTracking]);

  // Auto-refresh every 10 seconds when trip is active
  useEffect(() => {
    if (tracking?.status === 'active') {
      const interval = setInterval(fetchTracking, 10000);
      return () => clearInterval(interval);
    }
  }, [tracking?.status, fetchTracking]);

  /**
   * Handle pull to refresh
   */
  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    fetchTracking();
  }, [fetchTracking]);

  /**
   * Handle call driver
   */
  const handleCallDriver = useCallback(() => {
    const phone = tracking?.driver?.phone;
    if (phone) {
      Linking.openURL(`tel:${phone}`);
    } else {
      Alert.alert('Unable to call', 'Driver phone number not available');
    }
  }, [tracking?.driver?.phone]);

  /**
   * Handle share location
   */
  const handleShareLocation = useCallback(async () => {
    try {
      const response = await post('/api/tracking/share', { bookingId });
      
      if (response.success && response.data?.shareUrl) {
        Alert.alert(
          'Share Location',
          'Location sharing link created. Share with your contacts?',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Share',
              onPress: () => {
                // In a real app, use Share API
                Alert.alert('Link copied', response.data.shareUrl);
              },
            },
          ]
        );
      } else {
        Alert.alert('Error', 'Failed to create share link');
      }
    } catch (err) {
      Alert.alert('Error', 'Unable to share location');
    }
  }, [bookingId]);

  /**
   * Handle SOS triggered
   */
  const handleSOSTriggered = useCallback((response) => {
    console.log('SOS triggered:', response);
  }, []);

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Loading tracking...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error && !tracking) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle" size={48} color={colors.error} />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={fetchTracking}>
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Track Trip</Text>
        <TouchableOpacity
          style={styles.shareButton}
          onPress={handleShareLocation}
        >
          <Ionicons name="share-outline" size={24} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        {/* Map placeholder */}
        <View style={styles.mapContainer}>
          <View style={styles.mapPlaceholder}>
            <Ionicons name="map" size={64} color={colors.primary} />
            <Text style={styles.mapPlaceholderText}>Live Map</Text>
            {tracking?.driver?.currentLocation && (
              <Text style={styles.locationCoords}>
                Driver: {tracking.driver.currentLocation.lat.toFixed(4)}, {tracking.driver.currentLocation.lng.toFixed(4)}
              </Text>
            )}
          </View>
        </View>

        {/* Progress */}
        {tracking?.progress !== undefined && (
          <ProgressBar progress={tracking.progress} />
        )}

        {/* ETA */}
        <ETACard eta={tracking?.eta} status={tracking?.status} />

        {/* Driver info */}
        <DriverCard
          driver={tracking?.driver}
          vehicle={tracking?.vehicle}
          onCall={handleCallDriver}
        />

        {/* Location info */}
        <LocationInfo
          pickup={tracking?.pickup}
          dropoff={tracking?.dropoff}
        />

        {/* Last update */}
        {tracking?.lastUpdate && (
          <Text style={styles.lastUpdate}>
            Last updated: {new Date(tracking.lastUpdate).toLocaleTimeString()}
          </Text>
        )}
      </ScrollView>

      {/* SOS Button */}
      <View style={styles.sosContainer}>
        <SOSButton
          bookingId={bookingId}
          tripId={tracking?.tripId}
          onSOSTriggered={handleSOSTriggered}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: {
    padding: spacing.xs,
  },
  headerTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  shareButton: {
    padding: spacing.xs,
  },
  content: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    ...typography.body2,
    color: colors.textSecondary,
    marginTop: spacing.sm,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  errorText: {
    ...typography.body1,
    color: colors.error,
    textAlign: 'center',
    marginTop: spacing.md,
  },
  retryButton: {
    marginTop: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
  },
  retryButtonText: {
    ...typography.button,
    color: '#fff',
  },
  mapContainer: {
    height: 200,
    backgroundColor: colors.surface,
    margin: spacing.md,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
  },
  mapPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: `${colors.primary}10`,
  },
  mapPlaceholderText: {
    ...typography.body1,
    color: colors.primary,
    marginTop: spacing.xs,
  },
  locationCoords: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  progressContainer: {
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  progressBar: {
    height: 8,
    backgroundColor: colors.border,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.success,
    borderRadius: 4,
  },
  progressText: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    textAlign: 'center',
  },
  etaCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surface,
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
  },
  etaMain: {
    flex: 1,
  },
  etaLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  etaTime: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  etaDistance: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  statusBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
  },
  statusText: {
    ...typography.caption,
    color: '#fff',
    fontWeight: '600',
  },
  driverCard: {
    backgroundColor: colors.surface,
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
  },
  driverInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  driverAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  driverInitial: {
    ...typography.h3,
    color: '#fff',
  },
  driverDetails: {
    marginLeft: spacing.sm,
    flex: 1,
  },
  driverName: {
    ...typography.body1,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  ratingText: {
    ...typography.caption,
    color: colors.textSecondary,
    marginLeft: 4,
  },
  vehicleInfo: {
    backgroundColor: colors.background,
    padding: spacing.sm,
    borderRadius: borderRadius.sm,
    marginBottom: spacing.sm,
  },
  vehicleText: {
    ...typography.body2,
    color: colors.textPrimary,
  },
  licensePlate: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  callButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.success,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
  },
  callButtonText: {
    ...typography.button,
    color: '#fff',
    marginLeft: spacing.xs,
  },
  locationCard: {
    backgroundColor: colors.surface,
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  locationDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.success,
    marginTop: 4,
  },
  locationDotDest: {
    backgroundColor: colors.error,
  },
  locationLine: {
    width: 2,
    height: 24,
    backgroundColor: colors.border,
    marginLeft: 5,
    marginVertical: 4,
  },
  locationDetails: {
    marginLeft: spacing.sm,
    flex: 1,
  },
  locationLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  locationAddress: {
    ...typography.body2,
    color: colors.textPrimary,
    marginTop: 2,
  },
  lastUpdate: {
    ...typography.caption,
    color: colors.textTertiary,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  sosContainer: {
    padding: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
  },
});
