/**
 * Demo Mode Settings Screen
 * 
 * Allows users to toggle demo mode, view current role, and switch roles.
 * Requirements: 1.1, 5.4
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import {
  isDemoMode,
  setDemoMode,
  getDemoRole,
  switchRole,
  getConfig,
  resetDemoConfig,
} from '../../../src/services/demo/demoConfig';
import demoStateManager from '../../../src/services/demo/demoStateManager';
import { seedDemoData, clearSeedData } from '../../../src/services/demo/seedData';
import { colors, typography, spacing, borderRadius } from '../../../src/theme';

export default function DemoModeSettingsScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [demoEnabled, setDemoEnabled] = useState(false);
  const [currentRole, setCurrentRole] = useState(null);
  const [switching, setSwitching] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const loadConfig = useCallback(async () => {
    try {
      const config = await getConfig();
      setDemoEnabled(config.enabled);
      setCurrentRole(config.userRole);
    } catch (error) {
      console.error('Error loading demo config:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  const handleToggleDemoMode = useCallback(async (value) => {
    try {
      setLoading(true);
      await setDemoMode(value);
      setDemoEnabled(value);
      
      if (value) {
        // Seed initial data when enabling demo mode
        setSeeding(true);
        await seedDemoData();
        setSeeding(false);
        
        const role = await getDemoRole();
        setCurrentRole(role);
        
        Alert.alert(
          'Demo Mode Enabled',
          'You can now test the app without a backend connection. Sample data has been loaded.',
          [{ text: 'OK' }]
        );
      } else {
        // Clear demo data when disabling
        clearSeedData();
        demoStateManager.reset();
        setCurrentRole(null);
        
        Alert.alert(
          'Demo Mode Disabled',
          'The app will now connect to the real backend.',
          [{ text: 'OK' }]
        );
      }
    } catch (error) {
      console.error('Error toggling demo mode:', error);
      Alert.alert('Error', 'Failed to toggle demo mode. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  const handleSwitchRole = useCallback(async () => {
    if (!demoEnabled) {
      Alert.alert('Demo Mode Required', 'Please enable demo mode first.');
      return;
    }

    try {
      setSwitching(true);
      const result = await switchRole(demoStateManager);
      
      if (result.success) {
        setCurrentRole(result.role);
        Alert.alert(
          'Role Switched',
          `You are now logged in as a ${result.role}. Your previous ${result.previousRole} data is preserved.`,
          [{ text: 'OK' }]
        );
      } else {
        throw new Error(result.error || 'Failed to switch role');
      }
    } catch (error) {
      console.error('Error switching role:', error);
      Alert.alert('Error', error.message || 'Failed to switch role. Please try again.');
    } finally {
      setSwitching(false);
    }
  }, [demoEnabled]);

  const handleReseedData = useCallback(async () => {
    if (!demoEnabled) {
      Alert.alert('Demo Mode Required', 'Please enable demo mode first.');
      return;
    }

    Alert.alert(
      'Reseed Demo Data',
      'This will reset all demo data to initial state. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reseed',
          onPress: async () => {
            try {
              setSeeding(true);
              clearSeedData();
              demoStateManager.reset();
              await seedDemoData();
              Alert.alert('Success', 'Demo data has been reseeded.');
            } catch (error) {
              console.error('Error reseeding data:', error);
              Alert.alert('Error', 'Failed to reseed demo data.');
            } finally {
              setSeeding(false);
            }
          },
        },
      ]
    );
  }, [demoEnabled]);

  const handleResetConfig = useCallback(async () => {
    Alert.alert(
      'Reset Demo Configuration',
      'This will disable demo mode and clear all settings. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              await resetDemoConfig();
              clearSeedData();
              demoStateManager.reset();
              setDemoEnabled(false);
              setCurrentRole(null);
              Alert.alert('Success', 'Demo configuration has been reset.');
            } catch (error) {
              console.error('Error resetting config:', error);
              Alert.alert('Error', 'Failed to reset configuration.');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  }, []);

  const getRoleIcon = (role) => {
    return role === 'driver' ? 'car' : 'person';
  };

  const getRoleColor = (role) => {
    return role === 'driver' ? colors.primary : colors.success;
  };

  if (loading && !demoEnabled) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Loading settings...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
          accessibilityLabel="Go back"
          accessibilityRole="button"
        >
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Demo Mode</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* Demo Mode Toggle */}
        <View style={styles.section}>
          <View style={styles.toggleRow}>
            <View style={styles.toggleInfo}>
              <View style={styles.toggleIconContainer}>
                <Ionicons name="flask" size={24} color={colors.primary} />
              </View>
              <View style={styles.toggleTextContainer}>
                <Text style={styles.toggleTitle}>Demo Mode</Text>
                <Text style={styles.toggleDescription}>
                  Test the app without backend connection
                </Text>
              </View>
            </View>
            <Switch
              value={demoEnabled}
              onValueChange={handleToggleDemoMode}
              trackColor={{ false: colors.border, true: `${colors.primary}80` }}
              thumbColor={demoEnabled ? colors.primary : colors.textTertiary}
              disabled={loading}
              accessibilityLabel="Toggle demo mode"
              accessibilityRole="switch"
            />
          </View>
        </View>

        {/* Current Role Display */}
        {demoEnabled && currentRole && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Current Role</Text>
            <View style={styles.roleCard}>
              <View style={[styles.roleIconContainer, { backgroundColor: `${getRoleColor(currentRole)}20` }]}>
                <Ionicons
                  name={getRoleIcon(currentRole)}
                  size={32}
                  color={getRoleColor(currentRole)}
                />
              </View>
              <View style={styles.roleInfo}>
                <Text style={styles.roleName}>
                  {currentRole === 'driver' ? 'Driver' : 'Passenger'}
                </Text>
                <Text style={styles.roleDescription}>
                  {currentRole === 'driver'
                    ? 'Create trips, manage bookings, verify passengers'
                    : 'Search rides, book trips, track journeys'}
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Role Switch Button */}
        {demoEnabled && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Quick Actions</Text>
            
            <TouchableOpacity
              style={styles.actionButton}
              onPress={handleSwitchRole}
              disabled={switching}
              activeOpacity={0.7}
              accessibilityLabel="Switch role"
              accessibilityRole="button"
            >
              <View style={styles.actionIconContainer}>
                <Ionicons name="swap-horizontal" size={22} color={colors.primary} />
              </View>
              <View style={styles.actionTextContainer}>
                <Text style={styles.actionTitle}>Switch Role</Text>
                <Text style={styles.actionDescription}>
                  Switch to {currentRole === 'driver' ? 'passenger' : 'driver'} mode
                </Text>
              </View>
              {switching ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionButton}
              onPress={handleReseedData}
              disabled={seeding}
              activeOpacity={0.7}
              accessibilityLabel="Reseed demo data"
              accessibilityRole="button"
            >
              <View style={styles.actionIconContainer}>
                <Ionicons name="refresh" size={22} color={colors.primary} />
              </View>
              <View style={styles.actionTextContainer}>
                <Text style={styles.actionTitle}>Reseed Data</Text>
                <Text style={styles.actionDescription}>
                  Reset demo data to initial state
                </Text>
              </View>
              {seeding ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
              )}
            </TouchableOpacity>
          </View>
        )}

        {/* Info Section */}
        <View style={styles.infoSection}>
          <View style={styles.infoCard}>
            <Ionicons name="information-circle" size={20} color={colors.info} />
            <Text style={styles.infoText}>
              Demo mode allows you to test all app features with simulated data. 
              No real transactions or API calls are made.
            </Text>
          </View>
        </View>

        {/* Reset Button */}
        {demoEnabled && (
          <TouchableOpacity
            style={styles.resetButton}
            onPress={handleResetConfig}
            activeOpacity={0.7}
            accessibilityLabel="Reset demo configuration"
            accessibilityRole="button"
          >
            <Ionicons name="trash-outline" size={20} color={colors.error} />
            <Text style={styles.resetButtonText}>Reset Demo Configuration</Text>
          </TouchableOpacity>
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
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    ...typography.body2,
    color: colors.textSecondary,
    marginTop: spacing.md,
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
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  headerSpacer: {
    width: 40,
  },
  container: {
    flex: 1,
  },
  contentContainer: {
    paddingBottom: spacing.xl,
  },
  section: {
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
  },
  sectionTitle: {
    ...typography.caption,
    color: colors.textTertiary,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing.sm,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: borderRadius.md,
  },
  toggleInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  toggleIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: `${colors.primary}15`,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  toggleTextContainer: {
    flex: 1,
  },
  toggleTitle: {
    ...typography.body1,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  toggleDescription: {
    ...typography.caption,
    color: colors.textTertiary,
    marginTop: 2,
  },
  roleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: borderRadius.md,
  },
  roleIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  roleInfo: {
    flex: 1,
  },
  roleName: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  roleDescription: {
    ...typography.body2,
    color: colors.textSecondary,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.sm,
  },
  actionIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: `${colors.primary}15`,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  actionTextContainer: {
    flex: 1,
  },
  actionTitle: {
    ...typography.body1,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  actionDescription: {
    ...typography.caption,
    color: colors.textTertiary,
    marginTop: 2,
  },
  infoSection: {
    marginTop: spacing.lg,
    paddingHorizontal: spacing.md,
  },
  infoCard: {
    flexDirection: 'row',
    backgroundColor: `${colors.info}10`,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: `${colors.info}30`,
  },
  infoText: {
    ...typography.body2,
    color: colors.textSecondary,
    flex: 1,
    marginLeft: spacing.sm,
  },
  resetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.lg,
    marginHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.error,
  },
  resetButtonText: {
    ...typography.body1,
    fontWeight: '600',
    color: colors.error,
    marginLeft: spacing.sm,
  },
});
