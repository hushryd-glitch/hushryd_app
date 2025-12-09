/**
 * SearchResults Component
 * 
 * Displays a list of search results with loading, empty, and error states.
 * Uses virtualized FlatList for optimal performance with large datasets.
 * Requirements: 3.2, 3.3, 12.2
 */

import React, { useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import RideCard from './RideCard';
import {
  ITEM_HEIGHTS,
  createGetItemLayout,
  createKeyExtractor,
  FLATLIST_OPTIMIZATION_PROPS,
} from '../../utils/listUtils';

/**
 * @typedef {Object} SearchResultsProps
 * @property {Array} rides - Array of ride objects
 * @property {boolean} loading - Loading state
 * @property {string} [error] - Error message
 * @property {Function} onRidePress - Callback when a ride is pressed
 * @property {Function} [onRefresh] - Callback for pull-to-refresh
 * @property {Function} [onEndReached] - Callback when list end is reached
 * @property {boolean} [hasMore] - Whether more results are available
 * @property {string} [testID] - Test ID for testing
 */

/**
 * Empty state component
 */
const EmptyState = ({ hasSearched }) => (
  <View style={styles.emptyContainer}>
    <Text style={styles.emptyIcon}>🚗</Text>
    <Text style={styles.emptyTitle}>
      {hasSearched ? 'No rides found' : 'Search for rides'}
    </Text>
    <Text style={styles.emptySubtitle}>
      {hasSearched
        ? 'Try adjusting your search criteria or check back later'
        : 'Enter your source and destination to find available rides'}
    </Text>
  </View>
);

/**
 * Error state component
 */
const ErrorState = ({ message, onRetry }) => (
  <View style={styles.errorContainer}>
    <Text style={styles.errorIcon}>⚠️</Text>
    <Text style={styles.errorTitle}>Something went wrong</Text>
    <Text style={styles.errorMessage}>{message}</Text>
    {onRetry && (
      <Text style={styles.retryButton} onPress={onRetry}>
        Tap to retry
      </Text>
    )}
  </View>
);

/**
 * Loading footer component
 */
const LoadingFooter = ({ loading }) => {
  if (!loading) return null;
  return (
    <View style={styles.loadingFooter}>
      <ActivityIndicator size="small" color="#6366f1" />
      <Text style={styles.loadingText}>Loading more...</Text>
    </View>
  );
};

/**
 * SearchResults Component
 * @param {SearchResultsProps} props
 */
// Pre-computed layout function for virtualization optimization
const getItemLayout = createGetItemLayout(ITEM_HEIGHTS.RIDE_CARD);
const keyExtractor = createKeyExtractor('id');

export default function SearchResults({
  rides = [],
  loading = false,
  error = null,
  onRidePress,
  onRefresh,
  onEndReached,
  hasMore = false,
  testID,
}) {
  const [refreshing, setRefreshing] = React.useState(false);
  const hasSearched = rides.length > 0 || error || loading;

  const handleRefresh = useCallback(async () => {
    if (!onRefresh) return;
    setRefreshing(true);
    await onRefresh();
    setRefreshing(false);
  }, [onRefresh]);

  const handleEndReached = useCallback(() => {
    if (hasMore && !loading && onEndReached) {
      onEndReached();
    }
  }, [hasMore, loading, onEndReached]);

  const renderItem = useCallback(({ item, index }) => (
    <RideCard
      ride={item}
      onPress={onRidePress}
      testID={`ride-card-${index}`}
    />
  ), [onRidePress]);

  // Show loading state for initial load
  if (loading && rides.length === 0 && !error) {
    return (
      <View style={styles.loadingContainer} testID={testID}>
        <ActivityIndicator size="large" color="#6366f1" />
        <Text style={styles.loadingText}>Searching for rides...</Text>
      </View>
    );
  }

  // Show error state
  if (error && rides.length === 0) {
    return (
      <View style={styles.container} testID={testID}>
        <ErrorState message={error} onRetry={onRefresh} />
      </View>
    );
  }

  // Show empty state
  if (!loading && rides.length === 0) {
    return (
      <View style={styles.container} testID={testID}>
        <EmptyState hasSearched={hasSearched} />
      </View>
    );
  }

  return (
    <View style={styles.container} testID={testID}>
      <View style={styles.resultsHeader}>
        <Text style={styles.resultsCount}>
          {rides.length} ride{rides.length !== 1 ? 's' : ''} found
        </Text>
      </View>
      <FlatList
        data={rides}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              colors={['#6366f1']}
              tintColor="#6366f1"
            />
          ) : undefined
        }
        onEndReached={handleEndReached}
        onEndReachedThreshold={0.3}
        ListFooterComponent={<LoadingFooter loading={loading && rides.length > 0} />}
        // Virtualization optimizations (Requirements: 12.2)
        getItemLayout={getItemLayout}
        {...FLATLIST_OPTIMIZATION_PROPS}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#6b7280',
  },
  resultsHeader: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  resultsCount: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
  },
  listContent: {
    padding: 16,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  errorIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 8,
  },
  errorMessage: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 16,
  },
  retryButton: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6366f1',
  },
  loadingFooter: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 16,
  },
});
