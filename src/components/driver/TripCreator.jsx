/**
 * TripCreator Component
 * 
 * Multi-step form for drivers to create new trips with route selection.
 * Requirements: 5.1, 5.2
 */

import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { useRouter } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import LocationAutocomplete from '../search/LocationAutocomplete';
import {
  createTrip,
  getDriverVehicles,
  getDriverStatus,
  calculateHaversineDistance,
  estimateRoadDistance,
  estimateDuration,
} from '../../services/trip/tripService';

/**
 * @typedef {Object} TripCreatorProps
 * @property {Function} [onSuccess] - Callback when trip is created successfully
 * @property {Function} [onCancel] - Callback when user cancels
 */

/**
 * Format date for display
 * @param {Date} date
 * @returns {string}
 */
const formatDate = (date) => {
  return date.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

/**
 * Format time for display
 * @param {Date} date
 * @returns {string}
 */
const formatTime = (date) => {
  return date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
};

/**
 * TripCreator component for creating new trips
 * @param {TripCreatorProps} props
 */
export default function TripCreator({ onSuccess, onCancel }) {
  const router = useRouter();
  
  // Form state
  const [source, setSource] = useState({ address: '', coordinates: null, placeId: null });
  const [destination, setDestination] = useState({ address: '', coordinates: null, placeId: null });
  const [stopovers, setStopovers] = useState([]);
  const [scheduledDate, setScheduledDate] = useState(new Date());
  const [scheduledTime, setScheduledTime] = useState(new Date());
  const [availableSeats, setAvailableSeats] = useState(3);
  const [farePerSeat, setFarePerSeat] = useState('450');
  const [instantBooking, setInstantBooking] = useState(false);
  const [ladiesOnly, setLadiesOnly] = useState(false);
  const [description, setDescription] = useState('');
  
  // UI state
  const [loading, setLoading] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  
  // Driver data
  const [driverStatus, setDriverStatus] = useState(null);
  const [vehicles, setVehicles] = useState([]);
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  
  // Route data
  const [routeInfo, setRouteInfo] = useState(null);

  /**
   * Fetch driver status and vehicles on mount
   */
  useEffect(() => {
    fetchDriverData();
  }, []);

  /**
   * Calculate route when source/destination change
   */
  useEffect(() => {
    if (source.coordinates && destination.coordinates) {
      calculateRoute();
    } else {
      setRouteInfo(null);
    }
  }, [source.coordinates, destination.coordinates]);

  const fetchDriverData = async () => {
    try {
      setLoadingStatus(true);
      
      // Fetch driver status
      const statusResponse = await getDriverStatus();
      if (statusResponse.success) {
        setDriverStatus(statusResponse.data);
      }
      
      // Fetch vehicles
      const vehiclesResponse = await getDriverVehicles();
      if (vehiclesResponse.success && vehiclesResponse.data?.vehicles) {
        setVehicles(vehiclesResponse.data.vehicles);
        // Select first active vehicle by default
        const activeVehicle = vehiclesResponse.data.vehicles.find(v => v.isActive);
        if (activeVehicle) {
          setSelectedVehicle(activeVehicle._id);
        } else if (vehiclesResponse.data.vehicles.length > 0) {
          setSelectedVehicle(vehiclesResponse.data.vehicles[0]._id);
        }
      }
    } catch (err) {
      console.error('Failed to fetch driver data:', err);
    } finally {
      setLoadingStatus(false);
    }
  };

  /**
   * Calculate route distance and duration
   */
  const calculateRoute = useCallback(() => {
    if (!source.coordinates || !destination.coordinates) return;
    
    // Calculate straight-line distance using Haversine formula
    const straightLineDistance = calculateHaversineDistance(
      source.coordinates,
      destination.coordinates
    );
    
    // Estimate road distance (typically 1.3x straight-line)
    const roadDistance = estimateRoadDistance(straightLineDistance);
    
    // Estimate duration based on average speed
    const duration = estimateDuration(roadDistance);
    
    setRouteInfo({
      distance: roadDistance,
      duration: duration,
      straightLineDistance: straightLineDistance,
    });
  }, [source.coordinates, destination.coordinates]);

  /**
   * Handle source location selection
   */
  const handleSourceSelect = (location) => {
    setSource({
      address: location.address || '',
      coordinates: location.coordinates || null,
      placeId: location.placeId || null,
    });
  };

  /**
   * Handle destination location selection
   */
  const handleDestinationSelect = (location) => {
    setDestination({
      address: location.address || '',
      coordinates: location.coordinates || null,
      placeId: location.placeId || null,
    });
  };

  /**
   * Add a stopover
   */
  const addStopover = () => {
    if (stopovers.length < 3) {
      setStopovers([...stopovers, { address: '' }]);
    }
  };

  /**
   * Remove a stopover
   */
  const removeStopover = (index) => {
    setStopovers(stopovers.filter((_, i) => i !== index));
  };

  /**
   * Update stopover address
   */
  const updateStopover = (index, address) => {
    const updated = [...stopovers];
    updated[index] = { address };
    setStopovers(updated);
  };

  /**
   * Adjust available seats
   */
  const adjustSeats = (delta) => {
    setAvailableSeats(prev => Math.max(1, Math.min(6, prev + delta)));
  };

  /**
   * Handle date change
   */
  const handleDateChange = (event, selectedDate) => {
    setShowDatePicker(false);
    if (selectedDate) {
      setScheduledDate(selectedDate);
    }
  };

  /**
   * Handle time change
   */
  const handleTimeChange = (event, selectedTime) => {
    setShowTimePicker(false);
    if (selectedTime) {
      setScheduledTime(selectedTime);
    }
  };

  /**
   * Validate form data
   */
  const validateForm = () => {
    if (!source.address.trim()) {
      return 'Pickup location is required';
    }
    if (!destination.address.trim()) {
      return 'Drop location is required';
    }
    
    // Combine date and time
    const scheduledAt = new Date(scheduledDate);
    scheduledAt.setHours(scheduledTime.getHours(), scheduledTime.getMinutes(), 0, 0);
    
    if (scheduledAt <= new Date()) {
      return 'Scheduled time must be in the future';
    }
    
    const fare = parseFloat(farePerSeat);
    if (isNaN(fare) || fare <= 0) {
      return 'Price per seat must be greater than 0';
    }
    
    return null;
  };

  /**
   * Handle form submission
   */
  const handleSubmit = async () => {
    setError('');
    setSuccess(null);
    
    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }
    
    setLoading(true);
    
    try {
      // Combine date and time
      const scheduledAt = new Date(scheduledDate);
      scheduledAt.setHours(scheduledTime.getHours(), scheduledTime.getMinutes(), 0, 0);
      
      // Build trip data
      const tripData = {
        source: {
          address: source.address,
          ...(source.coordinates && { coordinates: source.coordinates }),
          ...(source.placeId && { placeId: source.placeId }),
        },
        destination: {
          address: destination.address,
          ...(destination.coordinates && { coordinates: destination.coordinates }),
          ...(destination.placeId && { placeId: destination.placeId }),
        },
        stopovers: stopovers.filter(s => s.address.trim()),
        scheduledAt: scheduledAt.toISOString(),
        availableSeats,
        farePerSeat: parseFloat(farePerSeat),
        instantBooking,
        ladiesOnly,
        description: description.trim(),
      };
      
      // Add vehicle if selected
      if (selectedVehicle) {
        tripData.vehicleId = selectedVehicle;
      }
      
      // Add route data if available
      if (routeInfo) {
        tripData.route = {
          distance: routeInfo.distance,
          duration: routeInfo.duration,
        };
      }
      
      const response = await createTrip(tripData);
      
      if (!response.success) {
        // Handle specific error codes
        if (response.code === 'DOCUMENTS_NEED_ATTENTION') {
          const docList = response.rejectedDocuments?.map(d => d.type).join(', ') || 'some documents';
          throw new Error(`Cannot create trip: ${docList} need attention. Please re-upload rejected documents.`);
        }
        throw new Error(response.error || 'Failed to create trip');
      }
      
      setSuccess({
        tripId: response.trip?.tripId || response.data?.trip?.tripId,
        otp: response.otp || response.data?.otp,
      });
      
      // Call success callback if provided
      if (onSuccess) {
        onSuccess(response);
      }
      
    } catch (err) {
      setError(err.message || 'Failed to create trip');
    } finally {
      setLoading(false);
    }
  };

  /**
   * Reset form
   */
  const resetForm = () => {
    setSource({ address: '', coordinates: null, placeId: null });
    setDestination({ address: '', coordinates: null, placeId: null });
    setStopovers([]);
    setScheduledDate(new Date());
    setScheduledTime(new Date());
    setAvailableSeats(3);
    setFarePerSeat('450');
    setInstantBooking(false);
    setLadiesOnly(false);
    setDescription('');
    setRouteInfo(null);
    setSuccess(null);
    setError('');
  };

  // Calculate estimated earnings
  const estimatedEarnings = parseFloat(farePerSeat || 0) * availableSeats;

  // Check verification status
  const isVerified = driverStatus?.verificationStatus === 'verified';
  const isPending = driverStatus?.verificationStatus === 'pending';

  if (loadingStatus) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* Error Display */}
        {error ? (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {/* Success Display */}
        {success ? (
          <View style={styles.successContainer}>
            <Text style={styles.successTitle}>🎉 Ride Published!</Text>
            <Text style={styles.successText}>Trip ID: {success.tripId}</Text>
            <Text style={styles.successText}>
              OTP for passengers: <Text style={styles.otpText}>{success.otp}</Text>
            </Text>
            <View style={styles.successActions}>
              <TouchableOpacity
                style={styles.viewTripsButton}
                onPress={() => router.push('/driver/trips')}
                accessibilityLabel="View my trips"
              >
                <Text style={styles.viewTripsButtonText}>View My Trips</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.createAnotherButton}
                onPress={resetForm}
                accessibilityLabel="Create another trip"
              >
                <Text style={styles.createAnotherButtonText}>Create Another</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}

        {/* Verification Status Warning */}
        {!isVerified && !isPending && (
          <View style={styles.warningContainer}>
            <Text style={styles.warningIcon}>⚠️</Text>
            <View style={styles.warningContent}>
              <Text style={styles.warningTitle}>Verification Required</Text>
              <Text style={styles.warningText}>
                Upload your documents to start publishing rides.
              </Text>
              <TouchableOpacity
                onPress={() => router.push('/driver/register')}
                accessibilityLabel="Upload documents"
              >
                <Text style={styles.warningLink}>Upload Documents →</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Route Details Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionNumber}>
              <Text style={styles.sectionNumberText}>1</Text>
            </View>
            <Text style={styles.sectionTitle}>Route Details</Text>
          </View>
          
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Leaving from</Text>
            <LocationAutocomplete
              placeholder="Enter pickup location"
              onLocationSelect={handleSourceSelect}
              initialValue={source.address}
              accessibilityLabel="Pickup location"
            />
          </View>
          
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Going to</Text>
            <LocationAutocomplete
              placeholder="Enter drop location"
              onLocationSelect={handleDestinationSelect}
              initialValue={destination.address}
              accessibilityLabel="Drop location"
            />
          </View>

          {/* Stopovers */}
          {stopovers.map((stop, index) => (
            <View key={index} style={styles.stopoverRow}>
              <TextInput
                style={styles.stopoverInput}
                value={stop.address}
                onChangeText={(text) => updateStopover(index, text)}
                placeholder={`Stopover ${index + 1}`}
                accessibilityLabel={`Stopover ${index + 1}`}
              />
              <TouchableOpacity
                style={styles.removeStopoverButton}
                onPress={() => removeStopover(index)}
                accessibilityLabel={`Remove stopover ${index + 1}`}
              >
                <Text style={styles.removeStopoverText}>✕</Text>
              </TouchableOpacity>
            </View>
          ))}
          
          {stopovers.length < 3 && (
            <TouchableOpacity
              style={styles.addStopoverButton}
              onPress={addStopover}
              accessibilityLabel="Add stopover"
            >
              <Text style={styles.addStopoverText}>+ Add Stopover</Text>
            </TouchableOpacity>
          )}

          {/* Route Info */}
          {routeInfo && (
            <View style={styles.routeInfoContainer}>
              <View style={styles.routeInfoItem}>
                <Text style={styles.routeInfoLabel}>Distance</Text>
                <Text style={styles.routeInfoValue}>{routeInfo.distance} km</Text>
              </View>
              <View style={styles.routeInfoItem}>
                <Text style={styles.routeInfoLabel}>Est. Duration</Text>
                <Text style={styles.routeInfoValue}>
                  {Math.floor(routeInfo.duration / 60)}h {routeInfo.duration % 60}m
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* Schedule Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionNumber}>
              <Text style={styles.sectionNumberText}>2</Text>
            </View>
            <Text style={styles.sectionTitle}>Schedule</Text>
          </View>
          
          <View style={styles.dateTimeRow}>
            <View style={styles.dateTimeItem}>
              <Text style={styles.inputLabel}>Date</Text>
              <TouchableOpacity
                style={styles.dateTimeButton}
                onPress={() => setShowDatePicker(true)}
                accessibilityLabel="Select date"
              >
                <Text style={styles.dateTimeButtonText}>{formatDate(scheduledDate)}</Text>
              </TouchableOpacity>
            </View>
            
            <View style={styles.dateTimeItem}>
              <Text style={styles.inputLabel}>Time</Text>
              <TouchableOpacity
                style={styles.dateTimeButton}
                onPress={() => setShowTimePicker(true)}
                accessibilityLabel="Select time"
              >
                <Text style={styles.dateTimeButtonText}>{formatTime(scheduledTime)}</Text>
              </TouchableOpacity>
            </View>
          </View>
          
          {showDatePicker && (
            <DateTimePicker
              value={scheduledDate}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={handleDateChange}
              minimumDate={new Date()}
            />
          )}
          
          {showTimePicker && (
            <DateTimePicker
              value={scheduledTime}
              mode="time"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={handleTimeChange}
            />
          )}
        </View>

        {/* Ride Preferences Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionNumber}>
              <Text style={styles.sectionNumberText}>3</Text>
            </View>
            <Text style={styles.sectionTitle}>Ride Preferences</Text>
          </View>
          
          {/* Seats */}
          <View style={styles.seatsRow}>
            <Text style={styles.inputLabel}>Available Seats</Text>
            <View style={styles.seatsControl}>
              <TouchableOpacity
                style={styles.seatButton}
                onPress={() => adjustSeats(-1)}
                accessibilityLabel="Decrease seats"
              >
                <Text style={styles.seatButtonText}>−</Text>
              </TouchableOpacity>
              <Text style={styles.seatsValue}>{availableSeats}</Text>
              <TouchableOpacity
                style={styles.seatButton}
                onPress={() => adjustSeats(1)}
                accessibilityLabel="Increase seats"
              >
                <Text style={styles.seatButtonText}>+</Text>
              </TouchableOpacity>
            </View>
          </View>
          
          {/* Fare */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Price per seat (₹)</Text>
            <TextInput
              style={styles.fareInput}
              value={farePerSeat}
              onChangeText={setFarePerSeat}
              keyboardType="numeric"
              placeholder="450"
              accessibilityLabel="Price per seat"
            />
          </View>
          
          {/* Options */}
          <View style={styles.optionsRow}>
            <TouchableOpacity
              style={[styles.optionButton, instantBooking && styles.optionButtonActive]}
              onPress={() => setInstantBooking(!instantBooking)}
              accessibilityLabel="Toggle instant booking"
            >
              <Text style={[styles.optionTitle, instantBooking && styles.optionTitleActive]}>
                ⚡ Instant Booking
              </Text>
              <Text style={styles.optionDescription}>Accept bookings automatically</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.optionButton, ladiesOnly && styles.optionButtonActive]}
              onPress={() => setLadiesOnly(!ladiesOnly)}
              accessibilityLabel="Toggle ladies only"
            >
              <Text style={[styles.optionTitle, ladiesOnly && styles.optionTitleActive]}>
                👩 Ladies Only
              </Text>
              <Text style={styles.optionDescription}>Only female passengers</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Description Section */}
        <View style={styles.section}>
          <Text style={styles.inputLabel}>Ride Description (Optional)</Text>
          <TextInput
            style={styles.descriptionInput}
            value={description}
            onChangeText={setDescription}
            placeholder="Add details about your ride, luggage space, pets, music, etc."
            multiline
            numberOfLines={3}
            accessibilityLabel="Ride description"
          />
        </View>

        {/* Earnings Summary */}
        <View style={styles.earningsCard}>
          <Text style={styles.earningsTitle}>Estimated Earnings</Text>
          <Text style={styles.earningsAmount}>₹{estimatedEarnings.toLocaleString('en-IN')}</Text>
          <Text style={styles.earningsDetail}>
            {availableSeats} seats × ₹{parseFloat(farePerSeat || 0).toLocaleString('en-IN')}
          </Text>
        </View>

        {/* Submit Button */}
        <TouchableOpacity
          style={[styles.submitButton, loading && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={loading}
          accessibilityLabel="Publish ride"
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.submitButtonText}>Publish Ride</Text>
          )}
        </TouchableOpacity>

        <Text style={styles.termsText}>
          By publishing, you agree to our Terms of Service
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}


const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#666',
  },
  errorContainer: {
    backgroundColor: '#fee2e2',
    borderWidth: 1,
    borderColor: '#ef4444',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  errorText: {
    color: '#dc2626',
    fontSize: 14,
    textAlign: 'center',
  },
  successContainer: {
    backgroundColor: '#dcfce7',
    borderWidth: 1,
    borderColor: '#22c55e',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    alignItems: 'center',
  },
  successTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#166534',
    marginBottom: 8,
  },
  successText: {
    fontSize: 14,
    color: '#166534',
    marginBottom: 4,
  },
  otpText: {
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontWeight: 'bold',
    fontSize: 16,
  },
  successActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  viewTripsButton: {
    backgroundColor: '#22c55e',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  viewTripsButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  createAnotherButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#22c55e',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  createAnotherButtonText: {
    color: '#22c55e',
    fontWeight: '600',
  },
  warningContainer: {
    backgroundColor: '#fef3c7',
    borderWidth: 1,
    borderColor: '#f59e0b',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  warningIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  warningContent: {
    flex: 1,
  },
  warningTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#92400e',
    marginBottom: 4,
  },
  warningText: {
    fontSize: 12,
    color: '#92400e',
    marginBottom: 8,
  },
  warningLink: {
    fontSize: 12,
    color: '#d97706',
    fontWeight: '600',
  },
  section: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#fff7ed',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  sectionNumberText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ea580c',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  stopoverRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  stopoverInput: {
    flex: 1,
    height: 48,
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    paddingHorizontal: 16,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  removeStopoverButton: {
    width: 40,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeStopoverText: {
    fontSize: 18,
    color: '#ef4444',
  },
  addStopoverButton: {
    paddingVertical: 8,
  },
  addStopoverText: {
    fontSize: 14,
    color: '#ea580c',
    fontWeight: '500',
  },
  routeInfoContainer: {
    flexDirection: 'row',
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 12,
    marginTop: 8,
  },
  routeInfoItem: {
    flex: 1,
    alignItems: 'center',
  },
  routeInfoLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  routeInfoValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  dateTimeRow: {
    flexDirection: 'row',
    gap: 12,
  },
  dateTimeItem: {
    flex: 1,
  },
  dateTimeButton: {
    height: 48,
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    paddingHorizontal: 16,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  dateTimeButtonText: {
    fontSize: 14,
    color: '#333',
  },
  seatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  seatsControl: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  seatButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#ddd',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  seatButtonText: {
    fontSize: 20,
    color: '#666',
  },
  seatsValue: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    minWidth: 24,
    textAlign: 'center',
  },
  fareInput: {
    height: 48,
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    paddingHorizontal: 16,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  optionsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  optionButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    backgroundColor: '#fff',
  },
  optionButtonActive: {
    borderColor: '#ea580c',
    backgroundColor: '#fff7ed',
  },
  optionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  optionTitleActive: {
    color: '#ea580c',
  },
  optionDescription: {
    fontSize: 11,
    color: '#999',
  },
  descriptionInput: {
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    minHeight: 80,
    textAlignVertical: 'top',
  },
  earningsCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  earningsTitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  earningsAmount: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  earningsDetail: {
    fontSize: 12,
    color: '#999',
  },
  submitButton: {
    backgroundColor: '#ea580c',
    borderRadius: 24,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  termsText: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
  },
});
