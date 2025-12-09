/**
 * TripManager Component
 * 
 * Displays and manages driver's trips with filtering by status.
 * Uses virtualized FlatList for optimal performance.
 * Requirements: 5.3, 12.2
 */

import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { getDriverTrips } from '../../services/trip/tripService';
import {
  TRIP_STATUS_CATEGORIES,
  getTripCategory,
  filterTripsByCategory,
} from '../../services/trip/tripUtils';
import {
  ITEM_HEIGHTS,
  createGetItemLayout,
  createKeyExtractor,
  FLATLIST_OPTIMIZATION_PROPS,
} from '../../utils/listUtils';

// Re-export for backward compatibility
export { TRIP_STATUS_CATEGORIES, getTripCategory, filterTripsByCategory };

// Pre-computed layout function for virtualization optimization
const getItemLayout = createGetItemLayout(ITEM_HEIGHTS.TRIP_CARD, 12); // 12px margin
const keyExtractor = createKeyExtractor('_id');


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
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
};

/**
 * Trip card component
 */
const TripCard = ({ trip, onPress }) => {
  const statusDisplay = getStatusDisplay(trip.status);
  
  return (
    <TouchableOpacity
      style={styles.tripCard}
      onPress={() => onPress(trip)}
      accessibilityLabel={`Trip from ${trip.source?.address || 'Unknown'} to ${trip.destination?.address || 'Unknown'}`}
    >
      <View style={styles.tripHeader}>
        <View style={styles.tripIdContainer}>
          <Text style={styles.tripId}>#{trip.tripId || trip._id?.slice(-6)}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: statusDisplay.color + '20' }]}>
          <Text style={[styles.statusText, { color: statusDisplay.color }]}>
            {statusDisplay.icon} {statusDisplay.label}
          </Text>
        </View>
      </View>
      
      <View style={styles.routeContainer}>
        <View style={styles.locationRow}>
          <View style={styles.locationDot} />
          <Text style={styles.locationText} numberOfLines={1}>
            {trip.source?.address || 'Unknown pickup'}
          </Text>
        </View>
        <View style={styles.routeLine} />
        <View style={styles.locationRow}>
          <View style={[styles.locationDot, styles.destinationDot]} />
          <Text style={styles.locationText} numberOfLines={1}>
            {trip.destination?.address || 'Unknown destination'}
          </Text>
        </View>
      </View>
      
      <View style={styles.tripDetails}>
        <View style={styles.detailItem}>
          <Text style={styles.detailLabel}>Date</Text>
          <Text style={styles.detailValue}>{formatDate(trip.scheduledAt)}</Text>
        </View>
        <View style={styles.detailItem}>
          <Text style={styles.detailLabel}>Seats</Text>
          <Text style={styles.detailValue}>{trip.availableSeats}/{trip.totalSeats || trip.availableSeats}</Text>
        </View>
        <View style={styles.detailItem}>
          <Text style={styles.detailLabel}>Fare</Text>
          <Text style={styles.detailValue}>₹{trip.farePerSeat}/seat</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};


/**
 * TripManager component
 * @param {Object} props
 * @param {Function} [props.onTripSelect] - Callback when trip is selected
 */
export default function TripManager({ onTripSelect }) {
  const router = useRouter();
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [activeCategory, setActiveCategory] = useState(TRIP_STATUS_CATEGORIES.UPCOMING);

  /**
   * Fetch driver's trips
   */
  const fetchTrips = useCallback(async () => {
    try {
      setError('');
      const response = await getDriverTrips({ limit: 50 });
      
      if (response.success) {
        setTrips(response.trips || response.data?.trips || []);
      } else {
        setError(response.error || 'Failed to load trips');
      }
    } catch (err) {
      setError(err.message || 'An unexpected error occurred');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchTrips();
  }, [fetchTrips]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    fetchTrips();
  }, [fetchTrips]);

  const handleTripPress = (trip) => {
    if (onTripSelect) {
      onTripSelect(trip);
    } else {
      router.push(`/driver/trips/${trip._id}`);
    }
  };

  const handleCreateTrip = () => {
    router.push('/driver/trips/new');
  };

  const filteredTrips = filterTripsByCategory(trips, activeCategory);

  const renderCategoryTab = (category, label) => (
    <TouchableOpacity
      key={category}
      style={[
        styles.categoryTab,
        activeCategory === category && styles.categoryTabActive,
      ]}
      onPress={() => setActiveCategory(category)}
      accessibilityLabel={`${label} trips`}
      accessibilityState={{ selected: activeCategory === category }}
    >
      <Text
        style={[
          styles.categoryTabText,
          activeCategory === category && styles.categoryTabTextActive,
        ]}
      >
        {label}
      </Text>
      <View style={[
        styles.categoryCount,
        activeCategory === category && styles.categoryCountActive,
      ]}>
        <Text style={[
          styles.categoryCountText,
          activeCategory === category && styles.categoryCountTextActive,
        ]}>
          {filterTripsByCategory(trips, category).length}
        </Text>
      </View>
    </TouchableOpacity>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyIcon}>📋</Text>
      <Text style={styles.emptyTitle}>No {activeCategory} trips</Text>
      <Text style={styles.emptyText}>
        {activeCategory === TRIP_STATUS_CATEGORIES.UPCOMING
          ? 'Create a new trip to get started'
          : `You don't have any ${activeCategory} trips yet`}
      </Text>
      {activeCategory === TRIP_STATUS_CATEGORIES.UPCOMING && (
        <TouchableOpacity
          style={styles.createButton}
          onPress={handleCreateTrip}
          accessibilityLabel="Create new trip"
        >
          <Text style={styles.createButtonText}>Create Trip</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading trips...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Category Tabs */}
      <View style={styles.categoryTabs}>
        {renderCategoryTab(TRIP_STATUS_CATEGORIES.UPCOMING, 'Upcoming')}
        {renderCategoryTab(TRIP_STATUS_CATEGORIES.ONGOING, 'Ongoing')}
        {renderCategoryTab(TRIP_STATUS_CATEGORIES.COMPLETED, 'Completed')}
      </View>

      {/* Error Display */}
      {error ? (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity onPress={handleRefresh}>
            <Text style={styles.retryText}>Tap to retry</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* Trip List with virtualization optimizations (Requirements: 12.2) */}
      <FlatList
        data={filteredTrips}
        keyExtractor={keyExtractor}
        renderItem={({ item }) => (
          <TripCard trip={item} onPress={handleTripPress} />
        )}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={renderEmptyState}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        showsVerticalScrollIndicator={false}
        // Virtualization optimizations
        getItemLayout={getItemLayout}
        {...FLATLIST_OPTIMIZATION_PROPS}
      />

      {/* Floating Create Button */}
      {activeCategory === TRIP_STATUS_CATEGORIES.UPCOMING && filteredTrips.length > 0 && (
        <TouchableOpacity
          style={styles.fab}
          onPress={handleCreateTrip}
          accessibilityLabel="Create new trip"
        >
          <Text style={styles.fabText}>+</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}


const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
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
  categoryTabs: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  categoryTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    marginHorizontal: 4,
    backgroundColor: '#f0f0f0',
  },
  categoryTabActive: {
    backgroundColor: '#007AFF',
  },
  categoryTabText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#666',
  },
  categoryTabTextActive: {
    color: '#fff',
  },
  categoryCount: {
    marginLeft: 6,
    backgroundColor: '#e0e0e0',
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
    minWidth: 20,
    alignItems: 'center',
  },
  categoryCountActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  categoryCountText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#666',
  },
  categoryCountTextActive: {
    color: '#fff',
  },
  errorContainer: {
    backgroundColor: '#fee2e2',
    borderWidth: 1,
    borderColor: '#ef4444',
    borderRadius: 12,
    padding: 16,
    margin: 16,
    alignItems: 'center',
  },
  errorText: {
    color: '#dc2626',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 8,
  },
  retryText: {
    color: '#007AFF',
    fontSize: 14,
    fontWeight: '600',
  },
  listContent: {
    padding: 16,
    paddingBottom: 80,
  },
  tripCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  tripHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  tripIdContainer: {
    backgroundColor: '#f0f0f0',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  tripId: {
    fontSize: 12,
    fontWeight: '600',
    color: '#666',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  routeContainer: {
    marginBottom: 12,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#4caf50',
    marginRight: 10,
  },
  destinationDot: {
    backgroundColor: '#ef4444',
  },
  routeLine: {
    width: 2,
    height: 16,
    backgroundColor: '#e0e0e0',
    marginLeft: 4,
    marginVertical: 2,
  },
  locationText: {
    flex: 1,
    fontSize: 14,
    color: '#333',
  },
  tripDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  detailItem: {
    alignItems: 'center',
  },
  detailLabel: {
    fontSize: 11,
    color: '#999',
    marginBottom: 2,
  },
  detailValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#333',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
    paddingHorizontal: 32,
  },
  createButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  createButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  fabText: {
    fontSize: 28,
    color: '#fff',
    fontWeight: '300',
  },
});
