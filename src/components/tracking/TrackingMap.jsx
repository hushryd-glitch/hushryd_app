/**
 * TrackingMap Component
 * 
 * Displays a map with vehicle location, ETA, and distance remaining.
 * Requirements: 6.1, 6.2
 */

import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Platform } from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';

/**
 * @typedef {Object} Coordinates
 * @property {number} lat
 * @property {number} lng
 */

/**
 * @typedef {Object} TrackingData
 * @property {Coordinates} vehicleLocation - Current vehicle location
 * @property {Coordinates} pickupLocation - Pickup point
 * @property {Coordinates} dropLocation - Drop-off point
 * @property {string} eta - Estimated time of arrival (ISO string)
 * @property {number} etaMinutes - ETA in minutes
 * @property {number} distanceRemaining - Distance remaining in km
 * @property {string} lastUpdate - Last update timestamp
 * @property {string} tripStatus - Current trip status
 */

/**
 * Format ETA for display
 * @param {string} eta - ISO date string
 * @param {number} etaMinutes - Minutes until arrival
 * @returns {string} Formatted ETA string
 */
export const formatETA = (eta, etaMinutes) => {
  if (!eta && !etaMinutes) return 'Calculating...';
  
  if (etaMinutes !== undefined && etaMinutes !== null) {
    if (etaMinutes < 1) return 'Arriving now';
    if (etaMinutes < 60) return `${Math.round(etaMinutes)} min`;
    const hours = Math.floor(etaMinutes / 60);
    const mins = Math.round(etaMinutes % 60);
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  }
  
  if (eta) {
    const etaDate = new Date(eta);
    return etaDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  
  return 'Calculating...';
};

/**
 * Format distance for display
 * @param {number} distance - Distance in km
 * @returns {string} Formatted distance string
 */
export const formatDistance = (distance) => {
  if (distance === undefined || distance === null) return 'Calculating...';
  if (distance < 1) return `${Math.round(distance * 1000)} m`;
  return `${distance.toFixed(1)} km`;
};

/**
 * Format last update time
 * @param {string} lastUpdate - ISO date string
 * @returns {string} Formatted time string
 */
export const formatLastUpdate = (lastUpdate) => {
  if (!lastUpdate) return '';
  
  const updateTime = new Date(lastUpdate);
  const now = new Date();
  const diffSeconds = Math.floor((now - updateTime) / 1000);
  
  if (diffSeconds < 10) return 'Just now';
  if (diffSeconds < 60) return `${diffSeconds}s ago`;
  if (diffSeconds < 3600) return `${Math.floor(diffSeconds / 60)}m ago`;
  
  return updateTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

/**
 * TrackingMap Component
 * @param {Object} props
 * @param {TrackingData} props.trackingData - Current tracking data
 * @param {boolean} props.loading - Loading state
 * @param {string} props.error - Error message
 * @param {Function} props.onRefresh - Refresh callback
 */
const TrackingMap = ({ 
  trackingData, 
  loading = false, 
  error = null,
  onRefresh,
}) => {
  const mapRef = useRef(null);
  const [mapReady, setMapReady] = useState(false);


  // Fit map to show all markers when data changes
  useEffect(() => {
    if (mapReady && mapRef.current && trackingData?.vehicleLocation) {
      const coordinates = [];
      
      if (trackingData.vehicleLocation) {
        coordinates.push({
          latitude: trackingData.vehicleLocation.lat,
          longitude: trackingData.vehicleLocation.lng,
        });
      }
      
      if (trackingData.pickupLocation) {
        coordinates.push({
          latitude: trackingData.pickupLocation.lat,
          longitude: trackingData.pickupLocation.lng,
        });
      }
      
      if (trackingData.dropLocation) {
        coordinates.push({
          latitude: trackingData.dropLocation.lat,
          longitude: trackingData.dropLocation.lng,
        });
      }
      
      if (coordinates.length > 1) {
        mapRef.current.fitToCoordinates(coordinates, {
          edgePadding: { top: 100, right: 50, bottom: 200, left: 50 },
          animated: true,
        });
      }
    }
  }, [mapReady, trackingData?.vehicleLocation]);

  const handleMapReady = () => {
    setMapReady(true);
  };

  // Get initial region based on vehicle location or default
  const getInitialRegion = () => {
    if (trackingData?.vehicleLocation) {
      return {
        latitude: trackingData.vehicleLocation.lat,
        longitude: trackingData.vehicleLocation.lng,
        latitudeDelta: 0.05,
        longitudeDelta: 0.05,
      };
    }
    // Default to India center
    return {
      latitude: 20.5937,
      longitude: 78.9629,
      latitudeDelta: 5,
      longitudeDelta: 5,
    };
  };

  // Render loading state
  if (loading && !trackingData) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4F46E5" />
          <Text style={styles.loadingText}>Loading tracking data...</Text>
        </View>
      </View>
    );
  }

  // Render error state
  if (error && !trackingData) {
    return (
      <View style={styles.container}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorIcon}>⚠️</Text>
          <Text style={styles.errorText}>{error}</Text>
          {onRefresh && (
            <Text style={styles.retryText} onPress={onRefresh}>
              Tap to retry
            </Text>
          )}
        </View>
      </View>
    );
  }

  // Render no data state
  if (!trackingData?.vehicleLocation) {
    return (
      <View style={styles.container}>
        <View style={styles.noDataContainer}>
          <Text style={styles.noDataIcon}>📍</Text>
          <Text style={styles.noDataText}>Waiting for location data...</Text>
          <Text style={styles.noDataSubtext}>
            The driver's location will appear here once the trip starts
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Map */}
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        initialRegion={getInitialRegion()}
        onMapReady={handleMapReady}
        showsUserLocation={true}
        showsMyLocationButton={true}
        showsCompass={true}
        loadingEnabled={true}
      >
        {/* Vehicle Marker */}
        {trackingData.vehicleLocation && (
          <Marker
            coordinate={{
              latitude: trackingData.vehicleLocation.lat,
              longitude: trackingData.vehicleLocation.lng,
            }}
            title="Vehicle"
            description="Current location"
            pinColor="#4F46E5"
          >
            <View style={styles.vehicleMarker}>
              <Text style={styles.vehicleMarkerText}>🚗</Text>
            </View>
          </Marker>
        )}

        {/* Pickup Marker */}
        {trackingData.pickupLocation && (
          <Marker
            coordinate={{
              latitude: trackingData.pickupLocation.lat,
              longitude: trackingData.pickupLocation.lng,
            }}
            title="Pickup"
            description="Your pickup point"
            pinColor="#10B981"
          >
            <View style={styles.pickupMarker}>
              <Text style={styles.markerText}>P</Text>
            </View>
          </Marker>
        )}

        {/* Drop Marker */}
        {trackingData.dropLocation && (
          <Marker
            coordinate={{
              latitude: trackingData.dropLocation.lat,
              longitude: trackingData.dropLocation.lng,
            }}
            title="Drop-off"
            description="Your destination"
            pinColor="#EF4444"
          >
            <View style={styles.dropMarker}>
              <Text style={styles.markerText}>D</Text>
            </View>
          </Marker>
        )}

        {/* Route line from vehicle to drop */}
        {trackingData.vehicleLocation && trackingData.dropLocation && (
          <Polyline
            coordinates={[
              {
                latitude: trackingData.vehicleLocation.lat,
                longitude: trackingData.vehicleLocation.lng,
              },
              {
                latitude: trackingData.dropLocation.lat,
                longitude: trackingData.dropLocation.lng,
              },
            ]}
            strokeColor="#4F46E5"
            strokeWidth={3}
            lineDashPattern={[10, 5]}
          />
        )}
      </MapView>

      {/* Info Panel */}
      <View style={styles.infoPanel}>
        <View style={styles.infoRow}>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>ETA</Text>
            <Text style={styles.infoValue}>
              {formatETA(trackingData.eta, trackingData.etaMinutes)}
            </Text>
          </View>
          <View style={styles.infoDivider} />
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Distance</Text>
            <Text style={styles.infoValue}>
              {formatDistance(trackingData.distanceRemaining)}
            </Text>
          </View>
        </View>
        
        {trackingData.lastUpdate && (
          <View style={styles.updateRow}>
            <Text style={styles.updateText}>
              Last updated: {formatLastUpdate(trackingData.lastUpdate)}
            </Text>
            {loading && (
              <ActivityIndicator size="small" color="#6B7280" style={styles.updateLoader} />
            )}
          </View>
        )}

        {trackingData.tripStatus && (
          <View style={styles.statusRow}>
            <View style={[
              styles.statusBadge,
              trackingData.tripStatus === 'in_progress' && styles.statusInProgress,
              trackingData.tripStatus === 'completed' && styles.statusCompleted,
            ]}>
              <Text style={styles.statusText}>
                {trackingData.tripStatus === 'in_progress' ? 'In Progress' : 
                 trackingData.tripStatus === 'completed' ? 'Completed' : 
                 trackingData.tripStatus}
              </Text>
            </View>
          </View>
        )}
      </View>
    </View>
  );
};


const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  map: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#6B7280',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#F3F4F6',
  },
  errorIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  errorText: {
    fontSize: 16,
    color: '#EF4444',
    textAlign: 'center',
    marginBottom: 12,
  },
  retryText: {
    fontSize: 14,
    color: '#4F46E5',
    fontWeight: '600',
  },
  noDataContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#F3F4F6',
  },
  noDataIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  noDataText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#374151',
    textAlign: 'center',
    marginBottom: 8,
  },
  noDataSubtext: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
  vehicleMarker: {
    backgroundColor: '#4F46E5',
    borderRadius: 20,
    padding: 8,
    borderWidth: 2,
    borderColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  vehicleMarkerText: {
    fontSize: 20,
  },
  pickupMarker: {
    backgroundColor: '#10B981',
    borderRadius: 16,
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  dropMarker: {
    backgroundColor: '#EF4444',
    borderRadius: 16,
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  markerText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  infoPanel: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 10,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  infoItem: {
    flex: 1,
    alignItems: 'center',
  },
  infoLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  infoValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
  },
  infoDivider: {
    width: 1,
    height: 40,
    backgroundColor: '#E5E7EB',
  },
  updateRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  updateText: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  updateLoader: {
    marginLeft: 8,
  },
  statusRow: {
    alignItems: 'center',
    marginTop: 12,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
  },
  statusInProgress: {
    backgroundColor: '#DBEAFE',
  },
  statusCompleted: {
    backgroundColor: '#D1FAE5',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
  },
});

export default TrackingMap;
