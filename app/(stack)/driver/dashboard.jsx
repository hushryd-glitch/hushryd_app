/**
 * Driver Dashboard Screen
 * 
 * Main dashboard for drivers showing verification status and pending documents.
 * Requirements: 4.1, 4.2, 4.5
 */

import { View, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Dashboard } from '../../../src/components/driver';
import { colors } from '../../../src/theme';

export default function DriverDashboardScreen() {
  const router = useRouter();

  const handleNavigateToDocuments = () => {
    // Navigate to documents upload screen
    // For now, navigate to register which has document upload
    router.push('/driver/register');
  };

  const handleNavigateToTrips = () => {
    router.push('/driver/trips/new');
  };

  const handleNavigateToRegister = () => {
    router.push('/driver/register');
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.container}>
        <Dashboard
          onNavigateToDocuments={handleNavigateToDocuments}
          onNavigateToTrips={handleNavigateToTrips}
          onNavigateToRegister={handleNavigateToRegister}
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
