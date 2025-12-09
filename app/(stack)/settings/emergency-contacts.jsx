/**
 * Emergency Contacts Settings Screen
 * 
 * Screen for managing emergency contacts.
 * Requirements: 4.1, 9.3
 */

import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Stack } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import EmergencyContacts from '../../../src/components/profile/EmergencyContacts';
import { colors } from '../../../src/theme';

export default function EmergencyContactsScreen() {
  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.container}>
        <Stack.Screen
          options={{
            title: 'Emergency Contacts',
            headerBackTitle: 'Back',
          }}
        />
        <EmergencyContacts />
      </View>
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
    backgroundColor: colors.surface,
  },
});
