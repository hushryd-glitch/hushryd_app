/**
 * Offline Indicator Component
 * 
 * Displays a banner when the device is offline.
 * Shows sync status and pending actions count.
 * Requirements: 10.3
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useNetworkStatus } from '../../hooks/useNetworkStatus';

/**
 * Offline indicator banner component
 * @param {Object} props
 * @param {Object} props.style - Additional styles for the container
 * @param {boolean} props.showSyncButton - Whether to show manual sync button
 * @returns {JSX.Element|null}
 */
export const OfflineIndicator = ({ style, showSyncButton = true }) => {
  const {
    isOffline,
    isSyncing,
    hasPendingSync,
    lastSyncTime,
    triggerSync,
  } = useNetworkStatus();

  // Don't render if online and no pending sync
  if (!isOffline && !hasPendingSync && !isSyncing) {
    return null;
  }

  const formatLastSync = (isoString) => {
    if (!isoString) return 'Never';
    const date = new Date(isoString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    return date.toLocaleDateString();
  };

  const handleSync = async () => {
    if (!isOffline && !isSyncing) {
      await triggerSync();
    }
  };

  return (
    <View style={[styles.container, isOffline ? styles.offline : styles.pending, style]}>
      <View style={styles.content}>
        <View style={styles.statusContainer}>
          {isOffline ? (
            <>
              <View style={styles.offlineDot} />
              <Text style={styles.statusText}>You're offline</Text>
            </>
          ) : hasPendingSync ? (
            <>
              <View style={styles.pendingDot} />
              <Text style={styles.statusText}>
                {isSyncing ? 'Syncing...' : 'Pending changes'}
              </Text>
            </>
          ) : null}
        </View>
        
        {lastSyncTime && (
          <Text style={styles.lastSyncText}>
            Last sync: {formatLastSync(lastSyncTime)}
          </Text>
        )}
      </View>

      {showSyncButton && !isOffline && hasPendingSync && (
        <TouchableOpacity
          style={styles.syncButton}
          onPress={handleSync}
          disabled={isSyncing}
        >
          {isSyncing ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.syncButtonText}>Sync</Text>
          )}
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  offline: {
    backgroundColor: '#ef4444',
  },
  pending: {
    backgroundColor: '#f59e0b',
  },
  content: {
    flex: 1,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  offlineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#fff',
    marginRight: 8,
  },
  pendingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#fff',
    marginRight: 8,
  },
  statusText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  lastSyncText: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 12,
    marginTop: 2,
  },
  syncButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 4,
    minWidth: 60,
    alignItems: 'center',
  },
  syncButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
});

export default OfflineIndicator;
