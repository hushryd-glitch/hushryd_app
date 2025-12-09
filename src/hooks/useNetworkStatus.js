/**
 * Network Status Hook for HushRyd Mobile App
 * 
 * Monitors network connectivity and triggers sync on reconnection.
 * Provides offline indicator state for UI display.
 * Requirements: 10.3, 10.4
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import NetInfo from '@react-native-community/netinfo';
import { syncQueuedActions, hasPendingActions, getLastSyncTime } from '../services/storage/offlineService';
import apiClient from '../services/api';

/**
 * @typedef {Object} NetworkStatus
 * @property {boolean} isConnected - Whether device has network connectivity
 * @property {boolean} isInternetReachable - Whether internet is actually reachable
 * @property {boolean} isOffline - Convenience flag for offline state
 * @property {string|null} connectionType - Type of connection (wifi, cellular, etc.)
 * @property {boolean} isSyncing - Whether sync is currently in progress
 * @property {string|null} lastSyncTime - ISO timestamp of last successful sync
 * @property {boolean} hasPendingSync - Whether there are pending actions to sync
 * @property {Object|null} syncResult - Result of last sync operation
 */

/**
 * Hook for monitoring network status and managing offline sync
 * @param {Object} options - Configuration options
 * @param {boolean} options.autoSync - Whether to auto-sync on reconnection (default: true)
 * @param {number} options.syncDebounceMs - Debounce time for sync in ms (default: 2000)
 * @returns {NetworkStatus & { triggerSync: Function, refreshStatus: Function }}
 */
export const useNetworkStatus = (options = {}) => {
  const { autoSync = true, syncDebounceMs = 2000 } = options;

  const [isConnected, setIsConnected] = useState(true);
  const [isInternetReachable, setIsInternetReachable] = useState(true);
  const [connectionType, setConnectionType] = useState(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState(null);
  const [hasPendingSync, setHasPendingSync] = useState(false);
  const [syncResult, setSyncResult] = useState(null);

  const wasOfflineRef = useRef(false);
  const syncTimeoutRef = useRef(null);

  // Computed offline state
  const isOffline = !isConnected || isInternetReachable === false;

  /**
   * Check for pending actions
   */
  const checkPendingActions = useCallback(async () => {
    try {
      const pending = await hasPendingActions();
      setHasPendingSync(pending);
    } catch (error) {
      console.error('Error checking pending actions:', error);
    }
  }, []);

  /**
   * Load last sync time from storage
   */
  const loadLastSyncTime = useCallback(async () => {
    try {
      const time = await getLastSyncTime();
      setLastSyncTime(time);
    } catch (error) {
      console.error('Error loading last sync time:', error);
    }
  }, []);

  /**
   * Trigger sync of queued actions
   * @returns {Promise<Object>} Sync result
   */
  const triggerSync = useCallback(async () => {
    if (isSyncing || isOffline) {
      return { success: false, reason: isSyncing ? 'sync_in_progress' : 'offline' };
    }

    setIsSyncing(true);
    setSyncResult(null);

    try {
      const result = await syncQueuedActions(apiClient);
      setSyncResult(result);
      
      // Update last sync time
      await loadLastSyncTime();
      
      // Check remaining pending actions
      await checkPendingActions();

      return result;
    } catch (error) {
      console.error('Sync error:', error);
      const errorResult = { success: false, error: error.message };
      setSyncResult(errorResult);
      return errorResult;
    } finally {
      setIsSyncing(false);
    }
  }, [isSyncing, isOffline, loadLastSyncTime, checkPendingActions]);

  /**
   * Debounced sync trigger for reconnection
   */
  const debouncedSync = useCallback(() => {
    if (syncTimeoutRef.current) {
      clearTimeout(syncTimeoutRef.current);
    }

    syncTimeoutRef.current = setTimeout(() => {
      triggerSync();
    }, syncDebounceMs);
  }, [triggerSync, syncDebounceMs]);

  /**
   * Handle network state changes
   */
  const handleNetworkChange = useCallback((state) => {
    const connected = state.isConnected ?? false;
    const reachable = state.isInternetReachable;
    const type = state.type;

    setIsConnected(connected);
    setIsInternetReachable(reachable);
    setConnectionType(type);

    const currentlyOffline = !connected || reachable === false;

    // Detect reconnection (was offline, now online)
    if (wasOfflineRef.current && !currentlyOffline && autoSync) {
      debouncedSync();
    }

    wasOfflineRef.current = currentlyOffline;
  }, [autoSync, debouncedSync]);

  /**
   * Refresh network status manually
   */
  const refreshStatus = useCallback(async () => {
    try {
      const state = await NetInfo.fetch();
      handleNetworkChange(state);
      await checkPendingActions();
      await loadLastSyncTime();
    } catch (error) {
      console.error('Error refreshing network status:', error);
    }
  }, [handleNetworkChange, checkPendingActions, loadLastSyncTime]);

  // Subscribe to network changes
  useEffect(() => {
    // Initial fetch
    NetInfo.fetch().then(handleNetworkChange);
    checkPendingActions();
    loadLastSyncTime();

    // Subscribe to changes
    const unsubscribe = NetInfo.addEventListener(handleNetworkChange);

    return () => {
      unsubscribe();
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current);
      }
    };
  }, [handleNetworkChange, checkPendingActions, loadLastSyncTime]);

  // Periodically check for pending actions
  useEffect(() => {
    const interval = setInterval(checkPendingActions, 30000); // Every 30 seconds
    return () => clearInterval(interval);
  }, [checkPendingActions]);

  return {
    isConnected,
    isInternetReachable,
    isOffline,
    connectionType,
    isSyncing,
    lastSyncTime,
    hasPendingSync,
    syncResult,
    triggerSync,
    refreshStatus,
  };
};

export default useNetworkStatus;
