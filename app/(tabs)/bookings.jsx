/**
 * Your Rides Tab Screen
 * 
 * Displays user's upcoming and past bookings with tabbed interface.
 * Uses virtualized FlatList for optimal performance.
 * Requirements: 3.4, 9.5, 12.2
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { getBookings } from '../../src/services/booking/bookingService';
import BookingCard from '../../src/components/booking/BookingCard';
import { Skeleton } from '../../src/components/ui/Skeleton';
import { colors, typography, spacing, borderRadius } from '../../src/theme';
import {
  ITEM_HEIGHTS,
  createGetItemLayout,
  createKeyExtractor,
  FLATLIST_OPTIMIZATION_PROPS,
} from '../../src/utils/listUtils';

const TABS = [
  { key: 'upcoming', label: 'Upcoming', icon: 'time-outline' },
  { key: 'past', label: 'Past', icon: 'checkmark-done-outline' },
];

const PAGE_LIMIT = 10;

// Pre-computed layout function for virtualization optimization
const getItemLayout = createGetItemLayout(ITEM_HEIGHTS.BOOKING_CARD, 12);
const keyExtractor = createKeyExtractor('id');

export default function BookingsScreen() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('upcoming');
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [pagination, setPagination] = useState({
    page: 1,
    totalPages: 1,
    hasNextPage: false,
  });
  const [error, setError] = useState(null);

  /**
   * Fetch bookings from API
   */
  const fetchBookings = useCallback(async (page = 1, append = false) => {
    try {
      if (page === 1) {
        setLoading(true);
      } else {
        setLoadingMore(true);
      }
      setError(null);

      const statusFilter = activeTab === 'upcoming' 
        ? 'pending,confirmed' 
        : 'completed,cancelled';

      const response = await getBookings({
        page,
        limit: PAGE_LIMIT,
        status: statusFilter,
      });

      if (response.success) {
        const newBookings = response.bookings || [];
        
        if (append) {
          setBookings(prev => [...prev, ...newBookings]);
        } else {
          setBookings(newBookings);
        }

        setPagination({
          page: response.pagination?.page || page,
          totalPages: response.pagination?.totalPages || 1,
          hasNextPage: response.pagination?.hasNextPage || false,
        });
      } else {
        setError(response.error || 'Failed to load bookings');
      }
    } catch (err) {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  }, [activeTab]);

  // Re-fetch bookings when screen comes into focus (handles role switching)
  useFocusEffect(
    useCallback(() => {
      fetchBookings(1, false);
    }, [fetchBookings])
  );

  // Also re-fetch when tab changes
  useEffect(() => {
    fetchBookings(1, false);
  }, [activeTab]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    fetchBookings(1, false);
  }, [fetchBookings]);

  const handleLoadMore = useCallback(() => {
    if (!loadingMore && pagination.hasNextPage) {
      fetchBookings(pagination.page + 1, true);
    }
  }, [loadingMore, pagination, fetchBookings]);

  const handleBookingPress = useCallback((booking) => {
    router.push(`/track/${booking.id}`);
  }, [router]);

  const renderBookingCard = useCallback(({ item, index }) => (
    <BookingCard
      booking={item}
      onPress={handleBookingPress}
      testID={`booking-card-${index}`}
    />
  ), [handleBookingPress]);

  const renderFooter = useCallback(() => {
    if (!loadingMore) return null;
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="small" color={colors.primary} />
      </View>
    );
  }, [loadingMore]);

  const renderEmptyState = useCallback(() => {
    if (loading) return null;
    
    return (
      <View style={styles.emptyContainer}>
        <View style={styles.emptyIconContainer}>
          <Ionicons 
            name={activeTab === 'upcoming' ? 'calendar-outline' : 'archive-outline'} 
            size={48} 
            color={colors.primary} 
          />
        </View>
        <Text style={styles.emptyTitle}>
          {activeTab === 'upcoming' 
            ? 'No upcoming rides' 
            : 'No past rides'}
        </Text>
        <Text style={styles.emptySubtitle}>
          {activeTab === 'upcoming'
            ? 'Search for rides and book your next trip!'
            : 'Your completed trips will appear here.'}
        </Text>
        {activeTab === 'upcoming' && (
          <TouchableOpacity
            style={styles.searchButton}
            onPress={() => router.push('/')}
            accessibilityLabel="Search for rides"
            accessibilityRole="button"
          >
            <Ionicons name="search" size={20} color={colors.textInverse} />
            <Text style={styles.searchButtonText}>Search Rides</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  }, [loading, activeTab, router]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Your Rides</Text>
      </View>

      {/* Tab Bar */}
      <View style={styles.tabBar}>
        {TABS.map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[
              styles.tab,
              activeTab === tab.key && styles.activeTab,
            ]}
            onPress={() => setActiveTab(tab.key)}
            accessibilityLabel={`${tab.label} bookings tab`}
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === tab.key }}
          >
            <Ionicons 
              name={tab.icon} 
              size={18} 
              color={activeTab === tab.key ? colors.primary : colors.textTertiary} 
              style={styles.tabIcon}
            />
            <Text
              style={[
                styles.tabText,
                activeTab === tab.key && styles.activeTabText,
              ]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Error State */}
      {error && (
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle-outline" size={24} color={colors.error} />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => fetchBookings(1, false)}
            accessibilityLabel="Retry loading bookings"
            accessibilityRole="button"
          >
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Loading State with Skeleton */}
      {loading && !refreshing ? (
        <View style={styles.skeletonContainer}>
          {[1, 2, 3].map((item) => (
            <View key={item} style={styles.skeletonCard}>
              <View style={styles.skeletonHeader}>
                <Skeleton width={44} height={44} variant="circle" />
                <View style={styles.skeletonHeaderText}>
                  <Skeleton width={120} height={16} variant="text" />
                  <Skeleton width={80} height={12} variant="text" style={styles.skeletonMt} />
                </View>
                <Skeleton width={60} height={24} variant="rectangle" />
              </View>
              <View style={styles.skeletonRoute}>
                <Skeleton width="100%" height={40} variant="rectangle" />
              </View>
              <View style={styles.skeletonFooter}>
                <Skeleton width={80} height={16} variant="text" />
                <Skeleton width={80} height={16} variant="text" />
                <Skeleton width={60} height={16} variant="text" />
              </View>
            </View>
          ))}
        </View>
      ) : (
        <FlatList
          data={bookings}
          renderItem={renderBookingCard}
          keyExtractor={keyExtractor}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              colors={[colors.primary]}
              tintColor={colors.primary}
            />
          }
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.3}
          ListFooterComponent={renderFooter}
          ListEmptyComponent={renderEmptyState}
          testID="bookings-list"
          getItemLayout={getItemLayout}
          {...FLATLIST_OPTIMIZATION_PROPS}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    backgroundColor: colors.background,
  },
  title: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.background,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTab: {
    borderBottomColor: colors.primary,
  },
  tabIcon: {
    marginRight: spacing.xs,
  },
  tabText: {
    ...typography.body2,
    fontWeight: '500',
    color: colors.textTertiary,
  },
  activeTabText: {
    color: colors.primary,
    fontWeight: '600',
  },
  listContent: {
    padding: spacing.md,
    flexGrow: 1,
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
  footerLoader: {
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
  },
  emptyIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: `${colors.primary}15`,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  emptyTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  emptySubtitle: {
    ...typography.body2,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  searchButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.lg,
    gap: spacing.xs,
  },
  searchButtonText: {
    ...typography.button,
    color: colors.textInverse,
  },
  errorContainer: {
    padding: spacing.md,
    alignItems: 'center',
    backgroundColor: `${colors.error}10`,
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    borderRadius: borderRadius.md,
  },
  errorText: {
    ...typography.body2,
    color: colors.error,
    marginVertical: spacing.sm,
    textAlign: 'center',
  },
  retryButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    backgroundColor: colors.error,
    borderRadius: borderRadius.md,
  },
  retryButtonText: {
    ...typography.body2,
    color: colors.textInverse,
    fontWeight: '500',
  },
  skeletonContainer: {
    padding: spacing.md,
  },
  skeletonCard: {
    backgroundColor: colors.background,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  skeletonHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  skeletonHeaderText: {
    flex: 1,
    marginLeft: spacing.md,
  },
  skeletonMt: {
    marginTop: spacing.xs,
  },
  skeletonRoute: {
    marginBottom: spacing.md,
  },
  skeletonFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.surface,
  },
});
