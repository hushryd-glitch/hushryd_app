/**
 * BookingForm Component
 * 
 * Form for selecting seats and pickup/drop points for booking.
 * Requirements: 3.4, 3.5
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
} from 'react-native';

/**
 * @typedef {Object} BookingFormProps
 * @property {Object} trip - Trip details
 * @property {number} trip.availableSeats - Available seats
 * @property {number} trip.farePerSeat - Fare per seat
 * @property {Object} trip.source - Source location
 * @property {Object} trip.destination - Destination location
 * @property {Function} onSubmit - Callback when form is submitted
 * @property {boolean} [loading] - Loading state
 */

/**
 * BookingForm component for seat selection and location input
 * @param {BookingFormProps} props
 */
export default function BookingForm({ trip, onSubmit, loading = false }) {
  const [seats, setSeats] = useState(1);
  const [pickupAddress, setPickupAddress] = useState(trip?.source?.address || '');
  const [dropAddress, setDropAddress] = useState(trip?.destination?.address || '');
  const [pickupLandmark, setPickupLandmark] = useState('');
  const [dropLandmark, setDropLandmark] = useState('');

  const maxSeats = trip?.availableSeats || 1;
  const farePerSeat = trip?.farePerSeat || 0;
  const totalFare = seats * farePerSeat;

  const handleIncreaseSeats = () => {
    if (seats < maxSeats) {
      setSeats(seats + 1);
    }
  };

  const handleDecreaseSeats = () => {
    if (seats > 1) {
      setSeats(seats - 1);
    }
  };

  const handleSubmit = () => {
    if (loading) return;

    // Validate coordinates are available
    const sourceCoords = trip?.source?.coordinates;
    const destCoords = trip?.destination?.coordinates;
    
    if (!sourceCoords?.lat || !sourceCoords?.lng) {
      console.warn('Missing source coordinates, using trip source');
    }
    if (!destCoords?.lat || !destCoords?.lng) {
      console.warn('Missing destination coordinates, using trip destination');
    }

    const bookingData = {
      seats,
      pickupPoint: {
        address: pickupAddress.trim(),
        coordinates: {
          lat: sourceCoords?.lat || 0,
          lng: sourceCoords?.lng || 0,
        },
        landmark: pickupLandmark?.trim() || undefined,
      },
      dropPoint: {
        address: dropAddress.trim(),
        coordinates: {
          lat: destCoords?.lat || 0,
          lng: destCoords?.lng || 0,
        },
        landmark: dropLandmark?.trim() || undefined,
      },
    };

    onSubmit(bookingData);
  };

  const isValid = pickupAddress.trim().length >= 5 && dropAddress.trim().length >= 5;

  return (
    <View style={styles.container}>
      {/* Seat Selection */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Number of Seats</Text>
        <View style={styles.seatSelector}>
          <TouchableOpacity
            style={[styles.seatButton, seats <= 1 && styles.seatButtonDisabled]}
            onPress={handleDecreaseSeats}
            disabled={seats <= 1}
            accessibilityLabel="Decrease seats"
          >
            <Text style={styles.seatButtonText}>−</Text>
          </TouchableOpacity>
          <View style={styles.seatCount}>
            <Text style={styles.seatCountText}>{seats}</Text>
            <Text style={styles.seatCountLabel}>
              {seats === 1 ? 'seat' : 'seats'}
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.seatButton, seats >= maxSeats && styles.seatButtonDisabled]}
            onPress={handleIncreaseSeats}
            disabled={seats >= maxSeats}
            accessibilityLabel="Increase seats"
          >
            <Text style={styles.seatButtonText}>+</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.availableText}>
          {maxSeats} {maxSeats === 1 ? 'seat' : 'seats'} available
        </Text>
      </View>

      {/* Pickup Point */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Pickup Point</Text>
        <TextInput
          style={styles.input}
          value={pickupAddress}
          onChangeText={setPickupAddress}
          placeholder="Enter pickup address"
          placeholderTextColor="#999"
          accessibilityLabel="Pickup address"
        />
        <TextInput
          style={styles.input}
          value={pickupLandmark}
          onChangeText={setPickupLandmark}
          placeholder="Landmark (optional)"
          placeholderTextColor="#999"
          accessibilityLabel="Pickup landmark"
        />
      </View>

      {/* Drop Point */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Drop Point</Text>
        <TextInput
          style={styles.input}
          value={dropAddress}
          onChangeText={setDropAddress}
          placeholder="Enter drop address"
          placeholderTextColor="#999"
          accessibilityLabel="Drop address"
        />
        <TextInput
          style={styles.input}
          value={dropLandmark}
          onChangeText={setDropLandmark}
          placeholder="Landmark (optional)"
          placeholderTextColor="#999"
          accessibilityLabel="Drop landmark"
        />
      </View>

      {/* Fare Summary */}
      <View style={styles.fareSection}>
        <View style={styles.fareRow}>
          <Text style={styles.fareLabel}>Fare per seat</Text>
          <Text style={styles.fareValue}>₹{farePerSeat}</Text>
        </View>
        <View style={styles.fareRow}>
          <Text style={styles.fareLabel}>Seats</Text>
          <Text style={styles.fareValue}>× {seats}</Text>
        </View>
        <View style={[styles.fareRow, styles.totalRow]}>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.totalValue}>₹{totalFare}</Text>
        </View>
      </View>

      {/* Submit Button */}
      <TouchableOpacity
        style={[styles.submitButton, (!isValid || loading) && styles.submitButtonDisabled]}
        onPress={handleSubmit}
        disabled={!isValid || loading}
        accessibilityLabel="Proceed to payment"
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.submitButtonText}>Proceed to Payment</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  seatSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  seatButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#007AFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  seatButtonDisabled: {
    backgroundColor: '#ccc',
  },
  seatButtonText: {
    fontSize: 24,
    color: '#fff',
    fontWeight: '600',
  },
  seatCount: {
    alignItems: 'center',
    marginHorizontal: 32,
  },
  seatCountText: {
    fontSize: 36,
    fontWeight: '700',
    color: '#333',
  },
  seatCountLabel: {
    fontSize: 14,
    color: '#666',
  },
  availableText: {
    textAlign: 'center',
    fontSize: 14,
    color: '#666',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 8,
    backgroundColor: '#fff',
  },
  fareSection: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  fareRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  fareLabel: {
    fontSize: 14,
    color: '#666',
  },
  fareValue: {
    fontSize: 14,
    color: '#333',
  },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: '#ddd',
    paddingTop: 8,
    marginTop: 8,
    marginBottom: 0,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#007AFF',
  },
  submitButton: {
    backgroundColor: '#007AFF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  submitButtonDisabled: {
    backgroundColor: '#ccc',
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
