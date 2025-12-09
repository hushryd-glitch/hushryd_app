/**
 * Notification Settings Screen
 * 
 * Allows users to manage their notification preferences.
 * Requirements: 4.1, 7.5
 */

import { useCallback } from 'react';
import { View, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NotificationPreferences } from '../../../src/components/settings';
import { colors } from '../../../src/theme';

export default function NotificationSettingsScreen() {
  const handlePreferencesChange = useCallback((newPreferences) => {
    // Preferences are automatically synced with backend by the component
    // This callback can be used for additional actions if needed
    console.log('Preferences updated:', newPreferences);
  }, []);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.content}>
        <NotificationPreferences onPreferencesChange={handlePreferencesChange} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    backgroundColor: colors.surface,
  },
});
