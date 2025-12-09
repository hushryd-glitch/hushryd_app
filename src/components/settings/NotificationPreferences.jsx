/**
 * NotificationPreferences Component
 * 
 * Allows users to manage their notification preferences.
 * Requirements: 7.5
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  Switch,
  StyleSheet,
  ActivityIndicator,
  Alert,
  ScrollView,
  RefreshControl,
} from 'react-native';
import {
  getNotificationPreferences,
  updateNotificationPreferences,
} from '../../services/notifications/pushService';

/**
 * @typedef {Object} NotificationPreferences
 * @property {boolean} bookingUpdates
 * @property {boolean} tripReminders
 * @property {boolean} promotions
 * @property {boolean} sosAlerts
 */

const DEFAULT_PREFERENCES = {
  bookingUpdates: true,
  tripReminders: true,
  promotions: false,
  sosAlerts: true,
};

const PREFERENCE_ITEMS = [
  {
    key: 'bookingUpdates',
    title: 'Booking Updates',
    description: 'Get notified about booking confirmations, cancellations, and changes',
  },
  {
    key: 'tripReminders',
    title: 'Trip Reminders',
    description: 'Receive reminders before your scheduled trips',
  },
  {
    key: 'promotions',
    title: 'Promotions & Offers',
    description: 'Stay updated with special offers and discounts',
  },
  {
    key: 'sosAlerts',
    title: 'SOS Alerts',
    description: 'Critical safety alerts and emergency notifications',
  },
];

/**
 * NotificationPreferences component for managing notification settings
 * @param {Object} props
 * @param {Function} [props.onPreferencesChange] - Callback when preferences change
 * @returns {JSX.Element}
 */
export default function NotificationPreferences({ onPreferencesChange }) {
  const [preferences, setPreferences] = useState(DEFAULT_PREFERENCES);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const loadPreferences = useCallback(async () => {
    try {
      setError(null);
      const data = await getNotificationPreferences();
      if (data) {
        setPreferences({ ...DEFAULT_PREFERENCES, ...data });
      }
    } catch (err) {
      setError('Failed to load notification preferences');
      console.error('Error loading preferences:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadPreferences();
  }, [loadPreferences]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    loadPreferences();
  }, [loadPreferences]);

  const handleToggle = useCallback(async (key) => {
    const newPreferences = {
      ...preferences,
      [key]: !preferences[key],
    };

    // Optimistic update
    setPreferences(newPreferences);
    setSaving(true);

    try {
      const success = await updateNotificationPreferences(newPreferences);
      if (success) {
        if (onPreferencesChange) {
          onPreferencesChange(newPreferences);
        }
      } else {
        // Revert on failure
        setPreferences(preferences);
        Alert.alert('Error', 'Failed to update notification preferences. Please try again.');
      }
    } catch (err) {
      // Revert on error
      setPreferences(preferences);
      Alert.alert('Error', 'Failed to update notification preferences. Please try again.');
      console.error('Error updating preferences:', err);
    } finally {
      setSaving(false);
    }
  }, [preferences, onPreferencesChange]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#FF6B35" />
        <Text style={styles.loadingText}>Loading preferences...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>{error}</Text>
        <Text style={styles.retryText} onPress={loadPreferences}>
          Tap to retry
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
      }
    >
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Notification Settings</Text>
        <Text style={styles.headerDescription}>
          Choose which notifications you'd like to receive
        </Text>
      </View>

      <View style={styles.preferencesContainer}>
        {PREFERENCE_ITEMS.map((item) => (
          <View key={item.key} style={styles.preferenceItem}>
            <View style={styles.preferenceInfo}>
              <Text style={styles.preferenceTitle}>{item.title}</Text>
              <Text style={styles.preferenceDescription}>{item.description}</Text>
            </View>
            <Switch
              value={preferences[item.key]}
              onValueChange={() => handleToggle(item.key)}
              disabled={saving}
              trackColor={{ false: '#E0E0E0', true: '#FFB299' }}
              thumbColor={preferences[item.key] ? '#FF6B35' : '#BDBDBD'}
              ios_backgroundColor="#E0E0E0"
              accessibilityLabel={`Toggle ${item.title}`}
              accessibilityHint={item.description}
            />
          </View>
        ))}
      </View>

      {saving && (
        <View style={styles.savingIndicator}>
          <ActivityIndicator size="small" color="#FF6B35" />
          <Text style={styles.savingText}>Saving...</Text>
        </View>
      )}

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          SOS alerts cannot be disabled for your safety during active trips.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#666',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    padding: 20,
  },
  errorText: {
    fontSize: 16,
    color: '#D32F2F',
    textAlign: 'center',
    marginBottom: 12,
  },
  retryText: {
    fontSize: 16,
    color: '#FF6B35',
    fontWeight: '600',
  },
  header: {
    padding: 20,
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  headerDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  preferencesContainer: {
    backgroundColor: '#FFF',
    marginTop: 16,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#E0E0E0',
  },
  preferenceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  preferenceInfo: {
    flex: 1,
    marginRight: 16,
  },
  preferenceTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  preferenceDescription: {
    fontSize: 13,
    color: '#666',
    lineHeight: 18,
  },
  savingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
  },
  savingText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#666',
  },
  footer: {
    padding: 20,
  },
  footerText: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    lineHeight: 18,
  },
});
