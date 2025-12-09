/**
 * Book Trip Screen
 * 
 * Displays trip details and booking form for passengers.
 * Requirements: 3.4, 3.5, 4.1, 4.2
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getTripDetails } from '../../../src/services/search/searchService';
import { createBooking, confirmBooking } from '../../../src/services/booking/bookingService';
import { BookingForm, FareBreakdown, BookingConfirmation } from '../../../src/components/booking';
import { colors, typography, spacing, borderRadius } from '../../../src/theme';

/**
 * BookTripScreen - Main booking flow screen
 */
export default function BookTripScreen() {
  const { tripId } = useLocalSearchParams();
  const router = useRouter();

  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [booking, setBooking] = useState(null);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [error, setError] = useState(null);
  const [step, setStep] = useState('form'); // 'form', 'payment', 'confirmation'

  useEffect(() => {
    loadTripDetails();
  }, [tripId]);

  const loadTripDetails = async () => {
    if (!tripId) {
      setError('Trip ID is required');
      setLoading(false);
      return;
    }

    try {
      setError(null);
      const response = await getTripDetails(tripId);

      if (response.success) {
        setTrip(response.trip);
      } else {
        setError(response.error || 'Failed to load trip details');
      }
    } catch (err) {
      setError('An error occurred while loading trip details');
      console.error('Load trip error:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    loadTripDetails();
  };

  const handleBookingSubmit = async (bookingData) => {
    setBookingLoading(true);
    setError(null);

    try {
      // Create booking
      const response = await createBooking(tripId, bookingData);

      if (!response.success) {
        Alert.alert('Booking Failed', response.error || 'Failed to create booking');
        setBookingLoading(false);
        return;
      }

      // For demo purposes, simulate payment confirmation
      // In production, this would integrate with Razorpay
      const paymentId = `PAY_${Date.now()}`;
      const confirmResponse = await confirmBooking(response.booking.id, paymentId);

      if (confirmResponse.success) {
        setBooking(confirmResponse.booking);
        setStep('confirmation');
      } else {
        Alert.alert('Payment Failed', confirmResponse.error || 'Failed to confirm payment');
      }
    } catch (err) {
      Alert.alert('Error', 'An error occurred while processing your booking');
      console.error('Booking error:', err);
    } finally {
      setBookingLoading(false);
    }
  };

  const handleViewBooking = () => {
    router.push(`/bookings`);
  };

  const handleGoHome = () => {
    router.replace('/');
  };

  // Loading state
  if (loading) {
    return (
      <SafeAreaView style={styles.centerContainer} edges={['top']}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Loading trip details...</Text>
      </SafeAreaView>
    );
  }

  // Error state
  if (error && !trip) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorIcon}>⚠️</Text>
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }

  // Confirmation step
  if (step === 'confirmation' && booking) {
    return (
      <ScrollView style={styles.container}>
        <BookingConfirmation
          booking={booking}
          onViewBooking={handleViewBooking}
          onGoHome={handleGoHome}
        />
      </ScrollView>
    );
  }

  // Booking form step
  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
      }
    >
      {/* Trip Summary */}
      <View style={styles.tripSummary}>
        <Text style={styles.tripTitle}>Trip Details</Text>
        
        <View style={styles.routeInfo}>
          <View style={styles.locationRow}>
            <View style={styles.locationDot} />
            <View style={styles.locationDetails}>
              <Text style={styles.locationLabel}>From</Text>
              <Text style={styles.locationText}>
                {trip?.source?.address || 'Unknown'}
              </Text>
            </View>
          </View>
          
          <View style={styles.routeLine} />
          
          <View style={styles.locationRow}>
            <View style={[styles.locationDot, styles.destinationDot]} />
            <View style={styles.locationDetails}>
              <Text style={styles.locationLabel}>To</Text>
              <Text style={styles.locationText}>
                {trip?.destination?.address || 'Unknown'}
              </Text>
            </View>
          </View>
        </View>

        {/* Driver Info */}
        {trip?.driver && (
          <View style={styles.driverInfo}>
            <View style={styles.driverAvatar}>
              <Text style={styles.driverInitial}>
                {trip.driver.name?.charAt(0) || 'D'}
              </Text>
            </View>
            <View style={styles.driverDetails}>
              <Text style={styles.driverName}>{trip.driver.name}</Text>
              <View style={styles.ratingRow}>
                <Text style={styles.ratingStar}>★</Text>
                <Text style={styles.ratingText}>
                  {trip.driver.rating?.toFixed(1) || 'N/A'}
                </Text>
                {trip.driver.verified && (
                  <View style={styles.verifiedBadge}>
                    <Text style={styles.verifiedText}>Verified</Text>
                  </View>
                )}
              </View>
            </View>
          </View>
        )}

        {/* Vehicle Info */}
        {trip?.vehicle && (
          <View style={styles.vehicleInfo}>
            <Text style={styles.vehicleText}>
              {trip.vehicle.make} {trip.vehicle.model} • {trip.vehicle.color}
            </Text>
            <Text style={styles.vehicleType}>{trip.vehicle.type}</Text>
          </View>
        )}

        {/* Departure Time */}
        <View style={styles.departureInfo}>
          <Text style={styles.departureLabel}>Departure</Text>
          <Text style={styles.departureTime}>
            {trip?.departureTime
              ? new Date(trip.departureTime).toLocaleString()
              : 'Not specified'}
          </Text>
        </View>
      </View>

      {/* Fare Breakdown */}
      <View style={styles.fareSection}>
        <FareBreakdown
          farePerSeat={trip?.farePerSeat || 0}
          seats={1}
          platformFee={Math.round((trip?.farePerSeat || 0) * 0.1)}
        />
      </View>

      {/* Booking Form */}
      <BookingForm
        trip={trip}
        onSubmit={handleBookingSubmit}
        loading={bookingLoading}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
    padding: spacing.lg,
  },
  loadingText: {
    marginTop: spacing.md,
    ...typography.body1,
    color: colors.textSecondary,
  },
  errorIcon: {
    fontSize: 48,
    marginBottom: spacing.md,
  },
  errorText: {
    ...typography.body1,
    color: colors.error,
    textAlign: 'center',
  },
  tripSummary: {
    backgroundColor: colors.background,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  tripTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  routeInfo: {
    marginBottom: spacing.md,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  locationDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.primary,
    marginTop: 4,
    marginRight: spacing.sm,
  },
  destinationDot: {
    backgroundColor: colors.success,
  },
  locationDetails: {
    flex: 1,
  },
  locationLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  locationText: {
    ...typography.body2,
    color: colors.textPrimary,
    fontWeight: '500',
  },
  routeLine: {
    width: 2,
    height: 24,
    backgroundColor: colors.border,
    marginLeft: 5,
    marginVertical: spacing.xs,
  },
  driverInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  driverAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  driverInitial: {
    ...typography.h3,
    color: colors.textInverse,
  },
  driverDetails: {
    flex: 1,
  },
  driverName: {
    ...typography.body1,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingStar: {
    fontSize: 14,
    color: colors.warning,
    marginRight: spacing.xs,
  },
  ratingText: {
    ...typography.body2,
    color: colors.textSecondary,
    marginRight: spacing.sm,
  },
  verifiedBadge: {
    backgroundColor: colors.success,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
  },
  verifiedText: {
    ...typography.caption,
    fontSize: 10,
    color: colors.textInverse,
    fontWeight: '600',
  },
  vehicleInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  vehicleText: {
    ...typography.body2,
    color: colors.textPrimary,
  },
  vehicleType: {
    ...typography.caption,
    color: colors.textSecondary,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
    textTransform: 'capitalize',
  },
  departureInfo: {
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  departureLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  departureTime: {
    ...typography.body1,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  fareSection: {
    padding: spacing.md,
    paddingTop: spacing.sm,
  },
});
