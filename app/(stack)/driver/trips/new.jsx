/**
 * Create Trip Screen
 * 
 * Screen for drivers to create new trips with route selection.
 * Requirements: 5.1, 5.2
 */

import { View, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { TripCreator } from '../../../../src/components/driver';

export default function CreateTripScreen() {
  const router = useRouter();

  /**
   * Handle successful trip creation
   * @param {Object} response - API response with trip data
   */
  const handleSuccess = (response) => {
    // Trip created successfully - TripCreator handles the success UI
    console.log('Trip created:', response.trip?.tripId || response.data?.trip?.tripId);
  };

  /**
   * Handle cancel action
   */
  const handleCancel = () => {
    router.back();
  };

  return (
    <View style={styles.container}>
      <TripCreator
        onSuccess={handleSuccess}
        onCancel={handleCancel}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
});
