import { useEffect, useState, useCallback } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { 
  registerForPushNotifications, 
  setupNotificationListeners 
} from '../src/services/notifications/pushService';
import { setSessionExpiryNavigation } from '../src/services/auth/authService';
import { initializeAppStateListener } from '../src/services/security/appStateService';
import { initializeApp } from '../src/services/splash/splashService';
import { initializeDemoMode } from '../src/services/demo';
import InAppBanner from '../src/components/notifications/InAppBanner';
import { DemoModeIndicator } from '../src/components/common';

export default function RootLayout() {
  const router = useRouter();
  const [notification, setNotification] = useState(null);
  const [showBanner, setShowBanner] = useState(false);
  const [appIsReady, setAppIsReady] = useState(false);
  const [initData, setInitData] = useState(null);
  const [demoConfig, setDemoConfig] = useState(null);

  // Handle foreground notifications
  const handleForegroundNotification = useCallback((parsedNotification) => {
    setNotification(parsedNotification);
    setShowBanner(true);
  }, []);

  // Handle navigation from notification tap
  const handleNavigate = useCallback((path) => {
    if (path && path !== '/') {
      router.push(path);
    }
  }, [router]);

  // Dismiss banner
  const handleDismissBanner = useCallback(() => {
    setShowBanner(false);
    setNotification(null);
  }, []);

  // Handle banner tap
  const handleBannerTap = useCallback(() => {
    if (notification?.data) {
      const { parseNotificationPayload, getDeepLinkPath } = require('../src/services/notifications/notificationUtils');
      const path = getDeepLinkPath(notification.data);
      handleDismissBanner();
      handleNavigate(path);
    }
  }, [notification, handleDismissBanner, handleNavigate]);

  // Handle session expiry - redirect to login
  const handleSessionExpiry = useCallback(() => {
    router.replace('/(auth)/login');
  }, [router]);

  // Handle demo mode role switch - force navigation refresh to update UI
  const handleDemoRoleSwitch = useCallback((newRole, user) => {
    console.log('[Demo Mode] Role switched to:', newRole);
    // Force navigation to refresh the current tab and update UI
    // Using replace to ensure the screen re-renders with new role data
    router.replace('/(tabs)');
  }, [router]);

  // Initialize app and load critical data during splash screen
  useEffect(() => {
    async function prepare() {
      try {
        // Initialize demo mode first (registers handlers)
        const demoModeConfig = await initializeDemoMode();
        setDemoConfig(demoModeConfig);
        
        // Load critical data and hide splash screen when ready
        const data = await initializeApp((loadedData) => {
          setInitData(loadedData);
        });
        setAppIsReady(true);
      } catch (error) {
        console.error('Error preparing app:', error);
        setAppIsReady(true); // Still show app even on error
      }
    }

    prepare();
  }, []);

  useEffect(() => {
    // Only set up services after app is ready
    if (!appIsReady) return;

    // Set up session expiry navigation
    setSessionExpiryNavigation(handleSessionExpiry);

    // Initialize app state listener for security (clears sensitive data on background)
    const cleanupAppState = initializeAppStateListener();

    // Register for push notifications
    registerForPushNotifications();

    // Set up notification listeners
    const cleanupNotifications = setupNotificationListeners(
      handleForegroundNotification,
      handleNavigate
    );

    return () => {
      cleanupAppState();
      cleanupNotifications();
    };
  }, [appIsReady, handleForegroundNotification, handleNavigate, handleSessionExpiry]);

  // Show loading indicator while app is preparing
  // Note: The actual splash screen is handled by expo-splash-screen
  // This is a fallback in case the splash screen hides before we're ready
  if (!appIsReady) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="auto" />
      {/* Demo Mode Indicator - shows floating badge when demo mode is active */}
      <DemoModeIndicator onRoleSwitch={handleDemoRoleSwitch} />
      {showBanner && notification && (
        <InAppBanner
          title={notification.title}
          body={notification.body}
          type={notification.data?.type}
          onDismiss={handleDismissBanner}
          onPress={handleBannerTap}
        />
      )}
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(stack)" />
        <Stack.Screen name="(onboarding)" />
      </Stack>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#6366f1',
  },
});
