/**
 * Search Tab (Home Screen)
 * 
 * Main search interface with prominent source/destination inputs,
 * date picker, and seat selector. Uses white background with orange accents.
 * Requirements: 3.2, 4.1, 4.2
 */

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import LocationAutocomplete from '../../src/components/search/LocationAutocomplete';
import SearchResults from '../../src/components/search/SearchResults';
import { searchRides } from '../../src/services/search/searchService';
import { colors, typography, spacing, borderRadius } from '../../src/theme';

/**
 * Date picker button component with new design
 */
const DatePickerButton = ({ date, onPress }) => {
  const displayDate = date
    ? new Date(date).toLocaleDateString('en-IN', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      })
    : 'Today';

  return (
    <TouchableOpacity
      style={styles.optionButton}
      onPress={onPress}
      accessibilityLabel="Select travel date"
      accessibilityRole="button"
    >
      <View style={styles.optionIconContainer}>
        <Ionicons name="calendar-outline" size={20} color={colors.primary} />
      </View>
      <View style={styles.optionTextContainer}>
        <Text style={styles.optionLabel}>Date</Text>
        <Text style={styles.optionValue}>{displayDate}</Text>
      </View>
    </TouchableOpacity>
  );
};

/**
 * Seats selector component with new design
 */
const SeatsSelector = ({ seats, onSeatsChange }) => {
  const decrementSeats = () => {
    if (seats > 1) onSeatsChange(seats - 1);
  };

  const incrementSeats = () => {
    if (seats < 6) onSeatsChange(seats + 1);
  };

  return (
    <View style={styles.seatsContainer}>
      <View style={styles.optionIconContainer}>
        <Ionicons name="people-outline" size={20} color={colors.primary} />
      </View>
      <View style={styles.optionTextContainer}>
        <Text style={styles.optionLabel}>Seats</Text>
        <View style={styles.seatsControls}>
          <TouchableOpacity
            style={[styles.seatsButton, seats <= 1 && styles.seatsButtonDisabled]}
            onPress={decrementSeats}
            disabled={seats <= 1}
            accessibilityLabel="Decrease seats"
          >
            <Ionicons 
              name="remove" 
              size={16} 
              color={seats <= 1 ? colors.textTertiary : colors.primary} 
            />
          </TouchableOpacity>
          <Text style={styles.seatsValue}>{seats}</Text>
          <TouchableOpacity
            style={[styles.seatsButton, seats >= 6 && styles.seatsButtonDisabled]}
            onPress={incrementSeats}
            disabled={seats >= 6}
            accessibilityLabel="Increase seats"
          >
            <Ionicons 
              name="add" 
              size={16} 
              color={seats >= 6 ? colors.textTertiary : colors.primary} 
            />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

export default function SearchScreen() {
  const router = useRouter();
  
  // Search form state
  const [source, setSource] = useState(null);
  const [destination, setDestination] = useState(null);
  const [date, setDate] = useState(null);
  const [seats, setSeats] = useState(1);
  
  // Results state
  const [rides, setRides] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [pagination, setPagination] = useState(null);

  const handleSourceSelect = useCallback((location) => {
    setSource(location);
  }, []);

  const handleDestinationSelect = useCallback((location) => {
    setDestination(location);
  }, []);

  const handleDatePress = useCallback(() => {
    const today = new Date();
    setDate(today.toISOString().split('T')[0]);
  }, []);

  const handleSearch = useCallback(async () => {
    if (!source?.address && !destination?.address) {
      setError('Please enter source or destination');
      return;
    }

    setLoading(true);
    setError(null);
    setHasSearched(true);

    try {
      const params = {
        from: source?.address,
        to: destination?.address,
        sourceCoords: source?.coordinates,
        destCoords: destination?.coordinates,
        date: date,
        seats: seats,
        page: 1,
        limit: 20,
      };

      const result = await searchRides(params);

      if (result.success) {
        setRides(result.rides || []);
        setPagination(result.pagination);
        setError(null);
      } else {
        setError(result.error || 'Failed to search rides');
        setRides([]);
      }
    } catch (err) {
      setError('An unexpected error occurred');
      setRides([]);
    } finally {
      setLoading(false);
    }
  }, [source, destination, date, seats]);

  const handleRidePress = useCallback((ride) => {
    const tripId = ride.id || ride.tripId;
    if (tripId) {
      router.push(`/book/${tripId}`);
    }
  }, [router]);

  const handleRefresh = useCallback(async () => {
    if (hasSearched) {
      await handleSearch();
    }
  }, [hasSearched, handleSearch]);

  const handleLoadMore = useCallback(async () => {
    if (!pagination?.hasNextPage || loading) return;

    setLoading(true);
    try {
      const params = {
        from: source?.address,
        to: destination?.address,
        sourceCoords: source?.coordinates,
        destCoords: destination?.coordinates,
        date: date,
        seats: seats,
        page: (pagination?.page || 1) + 1,
        limit: 20,
      };

      const result = await searchRides(params);

      if (result.success) {
        setRides(prev => [...prev, ...(result.rides || [])]);
        setPagination(result.pagination);
      }
    } catch (err) {
      // Silently fail for pagination errors
    } finally {
      setLoading(false);
    }
  }, [pagination, loading, source, destination, date, seats]);

  const handleSwapLocations = useCallback(() => {
    const tempSource = source;
    setSource(destination);
    setDestination(tempSource);
  }, [source, destination]);

  const canSearch = source?.address || destination?.address;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.greeting}>Find Your Ride</Text>
          <Text style={styles.subtitle}>Where would you like to go?</Text>
        </View>

        {/* Search Form Card */}
        <View style={styles.searchCard}>
          {/* Location Inputs */}
          <View style={styles.locationContainer}>
            {/* Route Line Indicator */}
            <View style={styles.routeIndicator}>
              <View style={styles.routeDotStart} />
              <View style={styles.routeLine} />
              <View style={styles.routeDotEnd} />
            </View>

            {/* Location Inputs */}
            <View style={styles.locationInputs}>
              <View style={styles.locationInputWrapper}>
                <LocationAutocomplete
                  placeholder="Enter pickup location"
                  onLocationSelect={handleSourceSelect}
                  initialValue={source?.address || ''}
                  testID="source-input"
                  accessibilityLabel="Pickup location"
                />
              </View>

              <View style={styles.divider} />

              <View style={styles.locationInputWrapper}>
                <LocationAutocomplete
                  placeholder="Enter drop location"
                  onLocationSelect={handleDestinationSelect}
                  initialValue={destination?.address || ''}
                  testID="destination-input"
                  accessibilityLabel="Drop location"
                />
              </View>
            </View>

            {/* Swap Button */}
            <TouchableOpacity
              style={styles.swapButton}
              onPress={handleSwapLocations}
              accessibilityLabel="Swap locations"
              accessibilityRole="button"
            >
              <Ionicons name="swap-vertical" size={20} color={colors.primary} />
            </TouchableOpacity>
          </View>

          {/* Date and Seats Row */}
          <View style={styles.optionsRow}>
            <DatePickerButton date={date} onPress={handleDatePress} />
            <SeatsSelector seats={seats} onSeatsChange={setSeats} />
          </View>

          {/* Search Button */}
          <TouchableOpacity
            style={[styles.searchButton, !canSearch && styles.searchButtonDisabled]}
            onPress={handleSearch}
            disabled={!canSearch || loading}
            accessibilityLabel="Search for rides"
            accessibilityRole="button"
          >
            <Ionicons name="search" size={20} color={colors.textInverse} />
            <Text style={styles.searchButtonText}>
              {loading ? 'Searching...' : 'Search Rides'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Results */}
        <View style={styles.resultsContainer}>
          {hasSearched ? (
            <SearchResults
              rides={rides}
              loading={loading}
              error={error}
              onRidePress={handleRidePress}
              onRefresh={handleRefresh}
              onEndReached={handleLoadMore}
              hasMore={pagination?.hasNextPage}
              testID="search-results"
            />
          ) : (
            <View style={styles.emptyStateContainer}>
              <View style={styles.emptyStateIcon}>
                <Ionicons name="car-sport-outline" size={48} color={colors.primary} />
              </View>
              <Text style={styles.emptyStateTitle}>Ready to travel?</Text>
              <Text style={styles.emptyStateText}>
                Enter your pickup and drop locations to find available rides
              </Text>
            </View>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  greeting: {
    ...typography.h2,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  subtitle: {
    ...typography.body2,
    color: colors.textSecondary,
  },
  searchCard: {
    backgroundColor: colors.background,
    marginHorizontal: spacing.md,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  locationContainer: {
    flexDirection: 'row',
    marginBottom: spacing.md,
  },
  routeIndicator: {
    width: 24,
    alignItems: 'center',
    paddingTop: 14,
    paddingBottom: 14,
  },
  routeDotStart: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.primary,
  },
  routeLine: {
    flex: 1,
    width: 2,
    backgroundColor: colors.border,
    marginVertical: 4,
  },
  routeDotEnd: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.success,
  },
  locationInputs: {
    flex: 1,
    marginLeft: spacing.sm,
  },
  locationInputWrapper: {
    zIndex: 2,
  },
  divider: {
    height: spacing.sm,
  },
  swapButton: {
    position: 'absolute',
    right: 0,
    top: '50%',
    transform: [{ translateY: -18 }],
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    zIndex: 3,
  },
  optionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  optionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  optionIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: `${colors.primary}15`,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  optionTextContainer: {
    flex: 1,
  },
  optionLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  optionValue: {
    ...typography.body2,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  seatsContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  seatsControls: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  seatsButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: `${colors.primary}15`,
    justifyContent: 'center',
    alignItems: 'center',
  },
  seatsButtonDisabled: {
    backgroundColor: colors.surface,
  },
  seatsValue: {
    ...typography.body1,
    fontWeight: '600',
    color: colors.textPrimary,
    marginHorizontal: spacing.sm,
    minWidth: 20,
    textAlign: 'center',
  },
  searchButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderRadius: borderRadius.lg,
    paddingVertical: 14,
    gap: spacing.sm,
  },
  searchButtonDisabled: {
    backgroundColor: colors.textTertiary,
  },
  searchButtonText: {
    ...typography.button,
    color: colors.textInverse,
  },
  resultsContainer: {
    flex: 1,
    marginTop: spacing.md,
  },
  emptyStateContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
  },
  emptyStateIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: `${colors.primary}15`,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  emptyStateTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  emptyStateText: {
    ...typography.body2,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
