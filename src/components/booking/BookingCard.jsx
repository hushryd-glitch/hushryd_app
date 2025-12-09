/**
 * BookingCard Component
 * 
 * Displays a single booking with trip details, status, and actions.
 * Requirements: 9.5
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';

/**
 * @typedef {Object} BookingCardProps
 * @property {Object} booking - Booking data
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
 * Get status color and label
 * @param {string} status - Booking status
 * @returns {Object} Status styling info
 */
const getStatusInfo = (status) => {
  const statusMap = {
    pending: { color: '#f59e0b', bgColor: '#fef3c7', label: 'Pending' },
    confirmed: { color: '#10b981', bgColor: '#d1fae5', label: 'Confirmed' },
    cancelled: { color: '#ef4444', bgColor: '#fee2e2', label: 'Cancelled' },
    completed: { color: '#6366f1', bgColor: '#e0e7ff', label: 'Completed' },
  };
  return statusMap[status] || statusMap.pending;
};

/**
 * BookingCard Component
 * @param {BookingCardProps} props
 */
export default function BookingCard({ booking, onPress, testID }) {
  const trip = booking?.trip;
  const { date, time } = formatDateTime(trip?.departureTime || booking?.createdAt);
  const statusInfo = getStatusInfo(booking?.status);
  
  const driverName = trip?.driver?.name || 'Unknown Driver';
  const sourceAddress = trip?.source?.address || trip?.source?.city || booking?.pickupPoint?.address || 'Unknown';
  const destAddress = trip?.destination?.address || trip?.destination?.city || booking?.dropPoint?.address || 'Unknown';
  const seats = booking?.seats || 0;
  const totalFare = booking?.totalFare || 0;
  // Use verificationCode if available, fallback to pin for backward compatibility (Requirements 7.2)
  const verificationCode = booking?.verificationCode || booking?.pin;

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={() => onPress?.(booking)}
      testID={testID}
      accessibilityLabel={`Booking from ${sourceAddress} to ${destAddress}, status ${statusInfo.label}`}
      accessibilityRole="button"
    >
      {/* Status Badge */}
      <View style={[styles.statusBadge, { backgroundColor: statusInfo.bgColor }]}>
        <Text style={[styles.statusText, { color: statusInfo.color }]}>
          {statusInfo.label}
        </Text>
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
            <Text style={styles.routeLabel}>From</Text>
            <Text style={styles.routeAddress} numberOfLines={1}>
              {sourceAddress}
            </Text>
          </View>
          <View style={styles.routePoint}>
            <Text style={styles.routeLabel}>To</Text>
            <Text style={styles.routeAddress} numberOfLines={1}>
              {destAddress}
            </Text>
          </View>
        </View>
      </View>

      {/* Trip Details */}
      <View style={styles.detailsContainer}>
        <View style={styles.detailItem}>
          <Text style={styles.detailLabel}>Date</Text>
          <Text style={styles.detailValue}>{date}</Text>
          <Text style={styles.detailSubvalue}>{time}</Text>
        </View>
        <View style={styles.detailItem}>
          <Text style={styles.detailLabel}>Seats</Text>
          <Text style={styles.detailValue}>{seats}</Text>
        </View>
        <View style={styles.detailItem}>
          <Text style={styles.detailLabel}>Total</Text>
          <Text style={[styles.detailValue, styles.fareValue]}>
            {formatFare(totalFare)}
          </Text>
        </View>
      </View>

      {/* Driver Info & PIN */}
      <View style={styles.footer}>
        <View style={styles.driverInfo}>
          {trip?.driver?.photo ? (
            <Image
              source={{ uri: trip.driver.photo }}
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
          <Text style={styles.driverName} numberOfLines={1}>
            {driverName}
          </Text>
        </View>
        
        {verificationCode && booking?.status === 'confirmed' && (
          <View style={styles.pinContainer}>
            <Text style={styles.pinLabel}>CODE</Text>
            <Text style={styles.pinValue}>{verificationCode}</Text>
          </View>
        )}
      </View>

      {/* Booking ID */}
      <Text style={styles.bookingId}>
        Booking #{booking?.bookingId || booking?.id?.slice(-8)}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  routeContainer: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  routeTimeline: {
    width: 20,
    alignItems: 'center',
    marginRight: 12,
  },
  routeDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#6366f1',
  },
  routeDotEnd: {
    backgroundColor: '#10b981',
  },
  routeLine: {
    width: 2,
    flex: 1,
    backgroundColor: '#e5e7eb',
    marginVertical: 4,
  },
  routeDetails: {
    flex: 1,
    justifyContent: 'space-between',
  },
  routePoint: {
    marginBottom: 8,
  },
  routeLabel: {
    fontSize: 11,
    color: '#9ca3af',
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  routeAddress: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '500',
  },
  detailsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#f3f4f6',
  },
  detailItem: {
    alignItems: 'center',
    flex: 1,
  },
  detailLabel: {
    fontSize: 11,
    color: '#9ca3af',
    marginBottom: 2,
    textTransform: 'uppercase',
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1f2937',
  },
  detailSubvalue: {
    fontSize: 12,
    color: '#6b7280',
  },
  fareValue: {
    color: '#6366f1',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },
  driverInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  driverPhoto: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 8,
  },
  driverPhotoPlaceholder: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#6366f1',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  driverInitial: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  driverName: {
    fontSize: 14,
    color: '#374151',
    flex: 1,
  },
  pinContainer: {
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    alignItems: 'center',
  },
  pinLabel: {
    fontSize: 10,
    color: '#6b7280',
    textTransform: 'uppercase',
  },
  pinValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1f2937',
    letterSpacing: 2,
  },
  bookingId: {
    fontSize: 11,
    color: '#9ca3af',
    marginTop: 12,
    textAlign: 'right',
  },
});
