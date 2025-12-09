/**
 * Driver Trips List Screen
 * 
 * Displays driver's trips with filtering by status (upcoming, ongoing, completed).
 * Requirements: 5.3
 */

import { View, StyleSheet } from 'react-native';
import { TripManager } from '../../../../src/components/driver';

export default function DriverTripsScreen() {
  return (
    <View style={styles.container}>
      <TripManager />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
});
