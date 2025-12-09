/**
 * RideCard Component
 * 
 * Displays a single ride result with driver info, vehicle details,
 * departure time, available seats, and fare per seat.
 * Uses the Card component with 8px border radius.
 * Requirements: 3.3, 6.1
 */

import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import Card from '../ui/Card';
import { colors, typography, spacing, borderRadius } from '../../theme';

/**
 * @typedef {Object} RideCardProps
 * @property {Object} ride - Ride data
 * @property {Function} onPress - Callback when card is pressed
 * @property {string} [testID] - Test ID for testing
 */

/**
 * Format date/time for display
 * @param {string} dateString - ISO date string
 * @returns {Object} Formatted date and time
 */
const formatDateTime = (dateString) => {
  if (!dateString) return { date: 'N/A', time: 'N/A' };
  
  const date = new Date(dateString);
  const dateOptions = { weekday: 'short', month: 'short', day: 'numeric' };
  const timeOptions = { hour: '2-digit', minute: '2-digit', hour12: true };
  
  return {
    date: date.toLocaleDateString('en-IN', dateOptions),
    time: date.toLocaleTimeString('en-IN', timeOptions),
  };
};

/**
 * Format fare for display
 * @param {number} fare - Fare amount
 * @returns {string} Formatted fare string
 */
const formatFare = (fare) => {
  if (fare === null || fare === undefined) return 'N/A';
  return `₹${fare.toLocaleString('en-IN')}`;
};

/**
 * RideCard Component
 * @param {RideCardProps} props
 */
export default function RideCard({ ride, onPress, testID }) {
  const { date, time } = formatDateTime(ride?.departureTime);
  
  const driverName = ride?.driver?.name || 'Unknown Driver';
  const driverRating = ride?.driver?.rating || 0;
  const vehicleType = ride?.vehicle?.type || 'Vehicle';
  const vehicleInfo = ride?.vehicle 
    ? `${ride.vehicle.make || ''} ${ride.vehicle.model || ''}`.trim() || vehicleType
    : vehicleType;
  const availableSeats = ride?.availableSeats ?? 0;
  const farePerSeat = ride?.farePerSeat ?? ride?.fare ?? 0;
  const sourceAddress = ride?.source?.address || ride?.source?.city || 'Unknown';
  const destAddress = ride?.destination?.address || ride?.destination?.city || 'Unknown';

  return (
    <Card
      elevated
      onPress={() => onPress?.(ride)}
      style={styles.container}
      accessibilityLabel={`Ride from ${sourceAddress} to ${destAddress} by ${driverName}`}
      testID={testID}
    >
      {/* Header: Driver Info */}
      <View style={styles.header}>
        <View style={styles.driverInfo}>
          {ride?.driver?.photo ? (
            <Image
              source={{ uri: ride.driver.photo }}
              style={styles.driverPhoto}
              accessibilityLabel={`${driverName}'s photo`}
            />
          ) : (
            <View style={styles.driverPhotoPlaceholder}>
              <Text style={styles.driverInitial}>
                {driverName.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
          <View style={styles.driverDetails}>
            <Text style={styles.driverName} numberOfLines={1}>
              {driverName}
            </Text>
            <View style={styles.ratingContainer}>
              <Text style={styles.ratingStar}>★</Text>
              <Text style={styles.ratingText}>
                {driverRating.toFixed(1)}
              </Text>
              {ride?.driver?.verified && (
                <View style={styles.verifiedBadge}>
                  <Text style={styles.verifiedText}>✓</Text>
                </View>
              )}
            </View>
          </View>
        </View>
        <View style={styles.fareContainer}>
          <Text style={styles.fareLabel}>per seat</Text>
          <Text style={styles.fareAmount}>{formatFare(farePerSeat)}</Text>
        </View>
      </View>

      {/* Route Info */}
      <View style={styles.routeContainer}>
        <View style={styles.routeTimeline}>
          <View style={styles.routeDot} />
          <View style={styles.routeLine} />
          <View style={[styles.routeDot, styles.routeDotEnd]} />
        </View>
        <View style={styles.routeDetails}>
          <View style={styles.routePoint}>
            <Text style={styles.routeAddress} numberOfLines={1}>
              {sourceAddress}
            </Text>
          </View>
          <View style={styles.routePoint}>
            <Text style={styles.routeAddress} numberOfLines={1}>
              {destAddress}
            </Text>
          </View>
        </View>
      </View>

      {/* Footer: Time, Vehicle, Seats */}
      <View style={styles.footer}>
        <View style={styles.footerItem}>
          <Text style={styles.footerLabel}>Departure</Text>
          <Text style={styles.footerValue}>{date}</Text>
          <Text style={styles.footerSubvalue}>{time}</Text>
        </View>
        <View style={styles.footerItem}>
          <Text style={styles.footerLabel}>Vehicle</Text>
          <Text style={styles.footerValue} numberOfLines={1}>
            {vehicleInfo}
          </Text>
          <Text style={styles.footerSubvalue}>{vehicleType}</Text>
        </View>
        <View style={styles.footerItem}>
          <Text style={styles.footerLabel}>Seats</Text>
          <Text style={[
            styles.footerValue,
            availableSeats <= 2 && styles.lowSeats
          ]}>
            {availableSeats}
          </Text>
          <Text style={styles.footerSubvalue}>available</Text>
        </View>
      </View>

      {/* Tags */}
      {(ride?.instantBooking || ride?.ladiesOnly) && (
        <View style={styles.tagsContainer}>
          {ride?.instantBooking && (
            <View style={[styles.tag, styles.instantTag]}>
              <Text style={styles.tagText}>Instant</Text>
            </View>
          )}
          {ride?.ladiesOnly && (
            <View style={[styles.tag, styles.ladiesTag]}>
              <Text style={styles.tagText}>Ladies Only</Text>
            </View>
          )}
        </View>
      )}
    </Card>
  );
}

/**
 * Extract display data from ride for testing
 * @param {Object} ride - Ride object
 * @returns {Object} Display data
 */
export const extractRideDisplayData = (ride) => {
  return {
    driverName: ride?.driver?.name || null,
    vehicleType: ride?.vehicle?.type || null,
    departureTime: ride?.departureTime || null,
    availableSeats: ride?.availableSeats ?? null,
    farePerSeat: ride?.farePerSeat ?? ride?.fare ?? null,
  };
};

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  driverInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  driverPhoto: {
    width: 44,
    height: 44,
    borderRadius: 22,
    marginRight: spacing.md,
  },
  driverPhotoPlaceholder: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  driverInitial: {
    color: colors.textInverse,
    ...typography.h3,
  },
  driverDetails: {
    flex: 1,
  },
  driverName: {
    ...typography.body1,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 2,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingStar: {
    color: colors.warning,
    fontSize: 14,
    marginRight: 2,
  },
  ratingText: {
    ...typography.body2,
    color: colors.textSecondary,
  },
  verifiedBadge: {
    backgroundColor: colors.success,
    borderRadius: 10,
    width: 16,
    height: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: spacing.xs,
  },
  verifiedText: {
    color: colors.textInverse,
    fontSize: 10,
    fontWeight: 'bold',
  },
  fareContainer: {
    alignItems: 'flex-end',
  },
  fareLabel: {
    ...typography.caption,
    color: colors.textTertiary,
    marginBottom: 2,
  },
  fareAmount: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.primary,
  },
  routeContainer: {
    flexDirection: 'row',
    marginBottom: spacing.md,
  },
  routeTimeline: {
    width: 20,
    alignItems: 'center',
    marginRight: spacing.md,
  },
  routeDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.primary,
  },
  routeDotEnd: {
    backgroundColor: colors.success,
  },
  routeLine: {
    width: 2,
    flex: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.xs,
  },
  routeDetails: {
    flex: 1,
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  routePoint: {
    marginBottom: spacing.sm,
  },
  routeAddress: {
    ...typography.body2,
    color: colors.textPrimary,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.surface,
  },
  footerItem: {
    alignItems: 'center',
    flex: 1,
  },
  footerLabel: {
    ...typography.caption,
    color: colors.textTertiary,
    marginBottom: 2,
    textTransform: 'uppercase',
  },
  footerValue: {
    ...typography.body2,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  footerSubvalue: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  lowSeats: {
    color: colors.error,
  },
  tagsContainer: {
    flexDirection: 'row',
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  tag: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
  },
  instantTag: {
    backgroundColor: `${colors.info}20`,
  },
  ladiesTag: {
    backgroundColor: `${colors.error}15`,
  },
  tagText: {
    ...typography.caption,
    fontWeight: '500',
    color: colors.textPrimary,
  },
});
