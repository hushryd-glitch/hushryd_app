/**
 * Search Screen
 * 
 * Main search interface for finding available rides.
 * Requirements: 3.1, 3.2, 3.3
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
import LocationAutocomplete from '../../src/components/search/LocationAutocomplete';
import SearchResults from '../../src/components/search/SearchResults';
import { searchRides } from '../../src/services/search/searchService';

/**
 * Date picker button component
 */
const DatePickerButton = ({ date, onPress }) => {
  const displayDate = date
    ? new Date(date).toLocaleDateString('en-IN', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      })
    : 'Select Date';

  return (
    <TouchableOpacity
      style={styles.dateButton}
      onPress={onPress}
      accessibilityLabel="Select travel date"
    >
      <Text style={styles.dateButtonLabel}>Date</Text>
      <Text style={styles.dateButtonValue}>{displayDate}</Text>
    </TouchableOpacity>
  );
};

/**
 * Seats selector component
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
      <Text style={styles.seatsLabel}>Seats</Text>
      <View style={styles.seatsControls}>
        <TouchableOpacity
          style={[styles.seatsButton, seats <= 1 && styles.seatsButtonDisabled]}
          onPress={decrementSeats}
          disabled={seats <= 1}
          accessibilityLabel="Decrease seats"
        >
          <Text style={styles.seatsButtonText}>−</Text>
        </TouchableOpacity>
        <Text style={styles.seatsValue}>{seats}</Text>
        <TouchableOpacity
          style={[styles.seatsButton, seats >= 6 && styles.seatsButtonDisabled]}
          onPress={incrementSeats}
          disabled={seats >= 6}
          accessibilityLabel="Increase seats"
        >
          <Text style={styles.seatsButtonText}>+</Text>
        </TouchableOpacity>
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

  /**
   * Handle source location selection
   */
  const handleSourceSelect = useCallback((location) => {
    setSource(location);
  }, []);

  /**
   * Handle destination location selection
   */
  const handleDestinationSelect = useCallback((location) => {
    setDestination(location);
  }, []);

  /**
   * Handle date selection
   */
  const handleDatePress = useCallback(() => {
    // For now, set to today's date
    // In a full implementation, this would open a date picker
    const today = new Date();
    setDate(today.toISOString().split('T')[0]);
  }, []);

  /**
   * Perform search
   */
  const handleSearch = useCallback(async () => {
    // Validate inputs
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

  /**
   * Handle ride card press
   */
  const handleRidePress = useCallback((ride) => {
    const tripId = ride.id || ride.tripId;
    if (tripId) {
      router.push(`/book/${tripId}`);
    }
  }, [router]);

  /**
   * Handle refresh
   */
  const handleRefresh = useCallback(async () => {
    if (hasSearched) {
      await handleSearch();
    }
  }, [hasSearched, handleSearch]);

  /**
   * Load more results
   */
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

  /**
   * Swap source and destination
   */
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
        {/* Search Form */}
        <View style={styles.searchForm}>
          <Text style={styles.title}>Find a Ride</Text>
          
          {/* Location Inputs */}
          <View style={styles.locationContainer}>
            <View style={styles.locationInputWrapper}>
              <Text style={styles.inputLabel}>From</Text>
              <LocationAutocomplete
                placeholder="Enter pickup location"
                onLocationSelect={handleSourceSelect}
                initialValue={source?.address || ''}
                testID="source-input"
                accessibilityLabel="Pickup location"
              />
            </View>

            <TouchableOpacity
              style={styles.swapButton}
              onPress={handleSwapLocations}
              accessibilityLabel="Swap locations"
            >
              <Text style={styles.swapIcon}>⇅</Text>
            </TouchableOpacity>

            <View style={styles.locationInputWrapper}>
              <Text style={styles.inputLabel}>To</Text>
              <LocationAutocomplete
                placeholder="Enter drop location"
                onLocationSelect={handleDestinationSelect}
                initialValue={destination?.address || ''}
                testID="destination-input"
                accessibilityLabel="Drop location"
              />
            </View>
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
          >
            <Text style={styles.searchButtonText}>
              {loading ? 'Searching...' : 'Search Rides'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Results */}
        <View style={styles.resultsContainer}>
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
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#fff',
  },
  container: {
    flex: 1,
  },
  searchForm: {
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1f2937',
    marginBottom: 16,
  },
  locationContainer: {
    marginBottom: 16,
  },
  locationInputWrapper: {
    marginBottom: 8,
    zIndex: 2,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6b7280',
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  swapButton: {
    position: 'absolute',
    right: 0,
    top: '50%',
    transform: [{ translateY: -16 }],
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 3,
  },
  swapIcon: {
    fontSize: 18,
    color: '#6366f1',
  },
  optionsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  dateButton: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  dateButtonLabel: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  dateButtonValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1f2937',
  },
  seatsContainer: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  seatsLabel: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  seatsControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  seatsButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#6366f1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  seatsButtonDisabled: {
    backgroundColor: '#d1d5db',
  },
  seatsButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  seatsValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
  },
  searchButton: {
    backgroundColor: '#6366f1',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
  },
  searchButtonDisabled: {
    backgroundColor: '#a5b4fc',
  },
  searchButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  resultsContainer: {
    flex: 1,
  },
});
