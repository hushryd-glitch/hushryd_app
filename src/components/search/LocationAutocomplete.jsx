/**
 * Location Autocomplete Component
 * 
 * Provides location search with Google Places autocomplete.
 * Requirements: 3.1
 */

import { useRef, useEffect } from 'react';
import { View, StyleSheet, TextInput } from 'react-native';
import { GooglePlacesAutocomplete } from 'react-native-google-places-autocomplete';
import Constants from 'expo-constants';

/**
 * @typedef {Object} Location
 * @property {string} address - Full address string
 * @property {Object} coordinates - Lat/lng coordinates
 * @property {number} coordinates.lat - Latitude
 * @property {number} coordinates.lng - Longitude
 * @property {string} [placeId] - Google Place ID
 */

/**
 * @typedef {Object} LocationAutocompleteProps
 * @property {string} placeholder - Input placeholder text
 * @property {Function} onLocationSelect - Callback when location is selected
 * @property {string} [initialValue] - Initial address value
 * @property {string} [testID] - Test ID for testing
 * @property {boolean} [autoFocus] - Auto focus on mount
 * @property {string} [accessibilityLabel] - Accessibility label
 */

// Get Google Maps API key from environment
const GOOGLE_MAPS_API_KEY = Constants.expoConfig?.extra?.googleMapsApiKey || '';

/**
 * Location Autocomplete Component
 * @param {LocationAutocompleteProps} props
 */
export default function LocationAutocomplete({
  placeholder = 'Enter location',
  onLocationSelect,
  initialValue = '',
  testID,
  autoFocus = false,
  accessibilityLabel,
}) {
  const ref = useRef(null);

  useEffect(() => {
    // Set initial value if provided
    if (initialValue && ref.current) {
      ref.current.setAddressText(initialValue);
    }
  }, [initialValue]);

  /**
   * Handle place selection from autocomplete
   * @param {Object} data - Place data
   * @param {Object} details - Place details with geometry
   */
  const handlePlaceSelect = (data, details) => {
    if (!details?.geometry?.location) {
      // If no details, just pass the description
      onLocationSelect?.({
        address: data.description || data.structured_formatting?.main_text || '',
        coordinates: null,
        placeId: data.place_id,
      });
      return;
    }

    const location = {
      address: data.description || details.formatted_address || '',
      coordinates: {
        lat: details.geometry.location.lat,
        lng: details.geometry.location.lng,
      },
      placeId: data.place_id,
    };

    onLocationSelect?.(location);
  };

  // If no API key, show a simple text input fallback
  if (!GOOGLE_MAPS_API_KEY) {
    return (
      <View style={styles.container} testID={testID}>
        <TextInput
          style={styles.fallbackInput}
          placeholder={placeholder}
          defaultValue={initialValue}
          autoFocus={autoFocus}
          accessibilityLabel={accessibilityLabel || placeholder}
          onChangeText={(text) => {
            onLocationSelect?.({
              address: text,
              coordinates: null,
              placeId: null,
            });
          }}
        />
      </View>
    );
  }

  return (
    <View style={styles.container} testID={testID}>
      <GooglePlacesAutocomplete
        ref={ref}
        placeholder={placeholder}
        onPress={handlePlaceSelect}
        fetchDetails={true}
        query={{
          key: GOOGLE_MAPS_API_KEY,
          language: 'en',
          components: 'country:in', // Restrict to India
        }}
        textInputProps={{
          autoFocus: autoFocus,
          accessibilityLabel: accessibilityLabel || placeholder,
        }}
        styles={{
          container: styles.autocompleteContainer,
          textInput: styles.textInput,
          listView: styles.listView,
          row: styles.row,
          description: styles.description,
          separator: styles.separator,
        }}
        enablePoweredByContainer={false}
        debounce={300}
        minLength={2}
        nearbyPlacesAPI="GooglePlacesSearch"
        GooglePlacesSearchQuery={{
          rankby: 'distance',
        }}
      />
    </View>
  );
}

// Export clearInput method for external use
LocationAutocomplete.clearInput = (ref) => {
  if (ref?.current) {
    ref.current.clear();
  }
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    zIndex: 1,
  },
  autocompleteContainer: {
    flex: 0,
  },
  textInput: {
    height: 48,
    fontSize: 16,
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  listView: {
    backgroundColor: '#fff',
    borderRadius: 8,
    marginTop: 4,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  row: {
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  description: {
    fontSize: 14,
    color: '#333',
  },
  separator: {
    height: 1,
    backgroundColor: '#e0e0e0',
  },
  fallbackInput: {
    height: 48,
    fontSize: 16,
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
});
