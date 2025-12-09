/**
 * Driver Registration Screen
 * 
 * Multi-step registration flow for drivers.
 * Requirements: 4.1, 4.2
 */

import { useState } from 'react';
import { View, StyleSheet, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RegistrationForm } from '../../../src/components/driver';
import { post } from '../../../src/services/api/client';
import { colors } from '../../../src/theme';

export default function DriverRegisterScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (personalDetails) => {
    setLoading(true);
    setError('');

    try {
      const response = await post('/driver/register', { personalDetails });

      if (!response.success) {
        setError(response.error || 'Registration failed. Please try again.');
        return;
      }

      // Navigate to vehicle details step
      Alert.alert(
        'Success',
        'Personal details saved. Please continue with vehicle details.',
        [
          {
            text: 'Continue',
            onPress: () => router.push('/driver/vehicle-details'),
          },
        ]
      );
    } catch (err) {
      setError(err.message || 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.container}>
        <RegistrationForm
          onSubmit={handleSubmit}
          loading={loading}
          error={error}
          currentStep={1}
        />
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
