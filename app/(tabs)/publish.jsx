/**
 * Publish Tab Screen
 * 
 * Shows trip creation form for drivers or "Become a Driver" prompt for passengers.
 * Requirements: 3.3
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { getToken } from '../../src/services/storage/secureStorage';
import { getProfile } from '../../src/services/profile/profileService';
import { isDemoMode, getDemoRole, getCurrentRoleUserData } from '../../src/services/demo/demoConfig';
import { colors, typography, spacing, borderRadius } from '../../src/theme';
import { Button } from '../../src/components/ui';
import { isDriver as checkIsDriver } from '../../src/utils/userRoleUtils';

/**
 * Become a Driver Prompt Component
 * Shown to users who are not registered as drivers
 */
const BecomeDriverPrompt = ({ onPress }) => {
  return (
    <View style={styles.promptContainer}>
      <View style={styles.promptIconContainer}>
        <Ionicons name="car-sport" size={64} color={colors.primary} />
      </View>
      <Text style={styles.promptTitle}>Share Your Ride</Text>
      <Text style={styles.promptDescription}>
        Driving somewhere? Publish your trip and earn by sharing your ride with fellow travelers.
      </Text>
      
      <View style={styles.benefitsContainer}>
        <View style={styles.benefitItem}>
          <View style={styles.benefitIcon}>
            <Ionicons name="wallet-outline" size={24} color={colors.primary} />
          </View>
          <View style={styles.benefitText}>
            <Text style={styles.benefitTitle}>Earn Money</Text>
            <Text style={styles.benefitDescription}>Cover your travel costs</Text>
          </View>
        </View>
        
        <View style={styles.benefitItem}>
          <View style={styles.benefitIcon}>
            <Ionicons name="people-outline" size={24} color={colors.primary} />
          </View>
          <View style={styles.benefitText}>
            <Text style={styles.benefitTitle}>Meet People</Text>
            <Text style={styles.benefitDescription}>Travel with verified users</Text>
          </View>
        </View>
        
        <View style={styles.benefitItem}>
          <View style={styles.benefitIcon}>
            <Ionicons name="leaf-outline" size={24} color={colors.primary} />
          </View>
          <View style={styles.benefitText}>
            <Text style={styles.benefitTitle}>Go Green</Text>
            <Text style={styles.benefitDescription}>Reduce carbon footprint</Text>
          </View>
        </View>
      </View>

      <Button
        label="Become a Driver"
        onPress={onPress}
        variant="primary"
        size="lg"
        style={styles.becomeDriverButton}
      />
    </View>
  );
};

/**
 * Driver Dashboard Component
 * Shown to registered drivers with quick actions
 */
const DriverDashboard = ({ onCreateTrip, onViewTrips, onViewEarnings }) => {
  return (
    <View style={styles.dashboardContainer}>
      <Text style={styles.dashboardTitle}>Publish a Trip</Text>
      <Text style={styles.dashboardSubtitle}>
        Share your upcoming journey and find passengers
      </Text>

      {/* Quick Actions */}
      <View style={styles.quickActions}>
        <TouchableOpacity
          style={styles.actionCard}
          onPress={onCreateTrip}
          accessibilityLabel="Create new trip"
          accessibilityRole="button"
        >
          <View style={[styles.actionIconContainer, { backgroundColor: `${colors.primary}15` }]}>
            <Ionicons name="add-circle" size={32} color={colors.primary} />
          </View>
          <Text style={styles.actionTitle}>New Trip</Text>
          <Text style={styles.actionDescription}>Publish a new ride</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionCard}
          onPress={onViewTrips}
          accessibilityLabel="View my trips"
          accessibilityRole="button"
        >
          <View style={[styles.actionIconContainer, { backgroundColor: `${colors.info}15` }]}>
            <Ionicons name="list" size={32} color={colors.info} />
          </View>
          <Text style={styles.actionTitle}>My Trips</Text>
          <Text style={styles.actionDescription}>Manage your rides</Text>
        </TouchableOpacity>
      </View>

      {/* Create Trip Button */}
      <Button
        label="Create New Trip"
        onPress={onCreateTrip}
        variant="primary"
        size="lg"
        icon={<Ionicons name="add" size={20} color={colors.textInverse} />}
        style={styles.createTripButton}
      />

      {/* Tips Section */}
      <View style={styles.tipsContainer}>
        <Text style={styles.tipsTitle}>Tips for a Great Trip</Text>
        <View style={styles.tipItem}>
          <Ionicons name="checkmark-circle" size={20} color={colors.success} />
          <Text style={styles.tipText}>Set a fair price for your route</Text>
        </View>
        <View style={styles.tipItem}>
          <Ionicons name="checkmark-circle" size={20} color={colors.success} />
          <Text style={styles.tipText}>Be clear about pickup points</Text>
        </View>
        <View style={styles.tipItem}>
          <Ionicons name="checkmark-circle" size={20} color={colors.success} />
          <Text style={styles.tipText}>Respond quickly to booking requests</Text>
        </View>
      </View>
    </View>
  );
};

/**
 * Publish Tab Screen
 */
export default function PublishScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isDriver, setIsDriver] = useState(false);
  const [user, setUser] = useState(null);

  /**
   * Load user profile to check driver status
   * Handles both real API and demo mode
   */
  const loadProfile = useCallback(async () => {
    try {
      // Check if demo mode is active
      const demoEnabled = await isDemoMode();
      
      if (demoEnabled) {
        // In demo mode, get role directly from demo config
        const demoRole = await getDemoRole();
        const demoUser = await getCurrentRoleUserData();
        
        setUser(demoUser);
        setIsDriver(demoRole === 'driver');
      } else {
        // Normal mode - fetch from API
        const token = await getToken();
        if (token) {
          const response = await getProfile();
          if (response.success) {
            setUser(response.profile);
            // Check if user is a registered driver
            setIsDriver(checkIsDriver(response.profile));
          }
        }
      }
    } catch (error) {
      console.error('Error loading profile:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Re-check profile when screen comes into focus (handles role switching)
  useFocusEffect(
    useCallback(() => {
      loadProfile();
    }, [loadProfile])
  );

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    loadProfile();
  }, [loadProfile]);

  const handleBecomeDriver = useCallback(() => {
    router.push('/driver/register');
  }, [router]);

  const handleCreateTrip = useCallback(() => {
    router.push('/driver/trips/new');
  }, [router]);

  const handleViewTrips = useCallback(() => {
    router.push('/driver/trips');
  }, [router]);

  const handleViewEarnings = useCallback(() => {
    router.push('/driver/earnings');
  }, [router]);

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.contentContainer}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Publish</Text>
        </View>

        {/* Content based on driver status */}
        {isDriver ? (
          <DriverDashboard
            onCreateTrip={handleCreateTrip}
            onViewTrips={handleViewTrips}
            onViewEarnings={handleViewEarnings}
          />
        ) : (
          <BecomeDriverPrompt onPress={handleBecomeDriver} />
        )}
      </ScrollView>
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
  contentContainer: {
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
  header: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  headerTitle: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  
  // Become Driver Prompt Styles
  promptContainer: {
    flex: 1,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xl,
    alignItems: 'center',
  },
  promptIconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: `${colors.primary}15`,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  promptTitle: {
    ...typography.h2,
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  promptDescription: {
    ...typography.body1,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.xl,
    paddingHorizontal: spacing.md,
  },
  benefitsContainer: {
    width: '100%',
    marginBottom: spacing.xl,
  },
  benefitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  benefitIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: `${colors.primary}15`,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  benefitText: {
    flex: 1,
  },
  benefitTitle: {
    ...typography.body1,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 2,
  },
  benefitDescription: {
    ...typography.body2,
    color: colors.textSecondary,
  },
  becomeDriverButton: {
    width: '100%',
  },

  // Driver Dashboard Styles
  dashboardContainer: {
    flex: 1,
    paddingHorizontal: spacing.md,
  },
  dashboardTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  dashboardSubtitle: {
    ...typography.body2,
    color: colors.textSecondary,
    marginBottom: spacing.lg,
  },
  quickActions: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  actionCard: {
    flex: 1,
    backgroundColor: colors.background,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  actionIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  actionTitle: {
    ...typography.body1,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 2,
  },
  actionDescription: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  createTripButton: {
    marginBottom: spacing.xl,
  },
  tipsContainer: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.xl,
  },
  tipsTitle: {
    ...typography.body1,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  tipItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  tipText: {
    ...typography.body2,
    color: colors.textSecondary,
    marginLeft: spacing.sm,
    flex: 1,
  },
});
