/**
 * Profile Tab Screen
 * 
 * User profile management with settings navigation.
 * Shows user avatar, name prominently with settings options.
 * Requirements: 3.5, 9.1, 9.2, 7.5
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  RefreshControl,
  Modal,
  Animated,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { getToken, clearToken } from '../../src/services/storage/secureStorage';
import {
  getProfile,
  updateProfile,
  uploadProfilePhoto,
} from '../../src/services/profile/profileService';
import { compressImage } from '../../src/services/upload/imageUtils';
import ProfileForm from '../../src/components/profile/ProfileForm';
import { colors, typography, spacing, borderRadius } from '../../src/theme';

const MENU_SECTIONS = [
  {
    title: 'Account',
    items: [
      {
        id: 'edit-profile',
        title: 'Edit Profile',
        icon: 'person-outline',
        action: 'edit-profile',
        description: 'Update your profile information',
      },
      {
        id: 'emergency',
        title: 'Emergency Contacts',
        icon: 'call-outline',
        route: '/settings/emergency-contacts',
        description: 'Manage emergency contacts',
      },
    ],
  },
  {
    title: 'Settings',
    items: [
      {
        id: 'notifications',
        title: 'Notifications',
        icon: 'notifications-outline',
        route: '/settings/notifications',
        description: 'Manage notification preferences',
      },
      {
        id: 'payments',
        title: 'Payment History',
        icon: 'wallet-outline',
        route: '/payments/history',
        description: 'View your transactions',
      },
      {
        id: 'demo-mode',
        title: 'Demo Mode',
        icon: 'flask-outline',
        route: '/settings/demo-mode',
        description: 'Test app without backend',
      },
    ],
  },
  {
    title: 'Driver',
    items: [
      {
        id: 'driver',
        title: 'Driver Dashboard',
        icon: 'car-outline',
        route: '/driver/dashboard',
        description: 'Manage your rides as a driver',
        driverOnly: true,
      },
      {
        id: 'become-driver',
        title: 'Become a Driver',
        icon: 'car-sport-outline',
        route: '/driver/register',
        description: 'Register as a HushRyd driver',
        passengerOnly: true,
      },
    ],
  },
  {
    title: 'Support',
    items: [
      {
        id: 'help',
        title: 'Help & Support',
        icon: 'help-circle-outline',
        route: null,
        description: 'Get help with your account',
      },
      {
        id: 'about',
        title: 'About HushRyd',
        icon: 'information-circle-outline',
        route: null,
        description: 'Learn more about HushRyd',
      },
    ],
  },
];

export default function ProfileScreen() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [showSuccessToast, setShowSuccessToast] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const toastOpacity = useRef(new Animated.Value(0)).current;
  const toastTranslateY = useRef(new Animated.Value(-50)).current;

  /**
   * Show success toast with animation
   * @param {string} message - Success message to display
   */
  const showToast = useCallback((message) => {
    setSuccessMessage(message);
    setShowSuccessToast(true);
    
    // Animate in
    Animated.parallel([
      Animated.timing(toastOpacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(toastTranslateY, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();

    // Auto hide after 3 seconds
    setTimeout(() => {
      Animated.parallel([
        Animated.timing(toastOpacity, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(toastTranslateY, {
          toValue: -50,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setShowSuccessToast(false);
      });
    }, 3000);
  }, [toastOpacity, toastTranslateY]);

  const loadProfile = useCallback(async () => {
    try {
      const token = await getToken();
      if (token) {
        const response = await getProfile();
        if (response.success) {
          setUser(response.profile);
        }
      }
    } catch (error) {
      console.error('Error loading profile:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Re-fetch profile when screen comes into focus (handles role switching)
  useFocusEffect(
    useCallback(() => {
      loadProfile();
    }, [loadProfile])
  );

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    loadProfile();
  }, [loadProfile]);

  const handleMenuPress = useCallback((item) => {
    if (item.action === 'edit-profile') {
      setShowEditModal(true);
    } else if (item.route) {
      router.push(item.route);
    } else {
      Alert.alert('Coming Soon', `${item.title} will be available soon.`);
    }
  }, [router]);

  const handleSaveProfile = useCallback(async (updates) => {
    setSaving(true);
    try {
      const response = await updateProfile(updates);
      if (response.success) {
        setUser(response.profile);
        setShowEditModal(false);
        showToast('Profile updated successfully');
      } else {
        throw new Error(response.error || 'Failed to update profile');
      }
    } catch (error) {
      Alert.alert('Error', error.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  }, [showToast]);

  const handlePhotoChange = useCallback(async (imageAsset) => {
    setPhotoUploading(true);
    try {
      let imageToUpload = imageAsset;
      if (compressImage) {
        try {
          const compressed = await compressImage(imageAsset, 800, 800);
          if (compressed) {
            imageToUpload = compressed;
          }
        } catch (compressError) {
          console.warn('Image compression failed, using original:', compressError);
        }
      }

      const response = await uploadProfilePhoto(imageToUpload);
      if (response.success) {
        setUser(prev => ({
          ...prev,
          profilePhoto: response.photoUrl || response.profile?.profilePhoto,
        }));
        showToast('Profile photo updated');
      } else {
        throw new Error(response.error || 'Failed to upload photo');
      }
    } catch (error) {
      Alert.alert('Error', error.message || 'Failed to upload photo');
    } finally {
      setPhotoUploading(false);
    }
  }, []);

  const handleLogout = useCallback(async () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            try {
              await clearToken();
              router.replace('/login');
            } catch (error) {
              console.error('Error logging out:', error);
              Alert.alert('Error', 'Failed to logout. Please try again.');
            }
          },
        },
      ]
    );
  }, [router]);

  const isDriver = user?.isDriver || user?.role === 'driver';

  const renderMenuItem = (item) => {
    // Filter items based on user role
    if (item.driverOnly && !isDriver) return null;
    if (item.passengerOnly && isDriver) return null;

    return (
      <TouchableOpacity
        key={item.id}
        style={styles.menuItem}
        onPress={() => handleMenuPress(item)}
        activeOpacity={0.7}
        accessibilityLabel={item.title}
        accessibilityRole="button"
      >
        <View style={styles.menuIconContainer}>
          <Ionicons name={item.icon} size={22} color={colors.primary} />
        </View>
        <View style={styles.menuTextContainer}>
          <Text style={styles.menuTitle}>{item.title}</Text>
          <Text style={styles.menuDescription}>{item.description}</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
      </TouchableOpacity>
    );
  };

  const renderSection = (section) => {
    const visibleItems = section.items.filter(item => {
      if (item.driverOnly && !isDriver) return false;
      if (item.passengerOnly && isDriver) return false;
      return true;
    });

    if (visibleItems.length === 0) return null;

    return (
      <View key={section.title} style={styles.section}>
        <Text style={styles.sectionTitle}>{section.title}</Text>
        <View style={styles.sectionContent}>
          {section.items.map(renderMenuItem)}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Success Toast */}
      {showSuccessToast && (
        <Animated.View
          style={[
            styles.toast,
            {
              opacity: toastOpacity,
              transform: [{ translateY: toastTranslateY }],
            },
          ]}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
        >
          <View style={styles.toastContent}>
            <View style={styles.toastIconContainer}>
              <Ionicons name="checkmark-circle" size={24} color={colors.success} />
            </View>
            <Text style={styles.toastText}>{successMessage}</Text>
          </View>
        </Animated.View>
      )}

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.contentContainer}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Profile Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.avatarContainer}
            onPress={() => setShowEditModal(true)}
            accessibilityLabel="Edit profile photo"
            accessibilityRole="button"
          >
            {user?.profilePhoto ? (
              <Image source={{ uri: user.profilePhoto }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Ionicons name="person" size={40} color={colors.textTertiary} />
              </View>
            )}
            <View style={styles.editBadge}>
              <Ionicons name="camera" size={14} color={colors.textInverse} />
            </View>
          </TouchableOpacity>
          
          <Text style={styles.userName}>
            {user?.name || 'HushRyd User'}
          </Text>
          <Text style={styles.userPhone}>
            {user?.phone || 'Phone not set'}
          </Text>
          {user?.email && (
            <Text style={styles.userEmail}>{user.email}</Text>
          )}
          
          {isDriver && (
            <View style={styles.driverBadge}>
              <Ionicons name="car" size={14} color={colors.primary} />
              <Text style={styles.driverBadgeText}>Driver</Text>
            </View>
          )}
        </View>

        {/* Menu Sections */}
        {MENU_SECTIONS.map(renderSection)}

        {/* Logout Button */}
        <TouchableOpacity
          style={styles.logoutButton}
          onPress={handleLogout}
          activeOpacity={0.7}
          accessibilityLabel="Logout"
          accessibilityRole="button"
        >
          <Ionicons name="log-out-outline" size={22} color={colors.error} />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>

        {/* App Version */}
        <Text style={styles.versionText}>HushRyd v1.0.0</Text>
      </ScrollView>

      {/* Edit Profile Modal */}
      <Modal
        visible={showEditModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowEditModal(false)}
      >
        <SafeAreaView style={styles.modalContainer} edges={['top']}>
          <View style={styles.modalHeader}>
            <TouchableOpacity
              onPress={() => setShowEditModal(false)}
              style={styles.modalCloseButton}
              accessibilityLabel="Close"
              accessibilityRole="button"
            >
              <Ionicons name="close" size={24} color={colors.textPrimary} />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Edit Profile</Text>
            <View style={styles.modalCloseButton} />
          </View>
          <ProfileForm
            profile={user}
            onSave={handleSaveProfile}
            onPhotoChange={handlePhotoChange}
            loading={saving}
            photoUploading={photoUploading}
          />
        </SafeAreaView>
      </Modal>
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
  },
  contentContainer: {
    paddingBottom: spacing.xl,
  },
  header: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: spacing.md,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: colors.primary,
  },
  avatarPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colors.border,
  },
  editBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.background,
  },
  userName: {
    ...typography.h2,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  userPhone: {
    ...typography.body1,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  userEmail: {
    ...typography.body2,
    color: colors.textTertiary,
  },
  driverBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: `${colors.primary}15`,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    marginTop: spacing.sm,
  },
  driverBadgeText: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '600',
    marginLeft: spacing.xs,
  },
  section: {
    marginTop: spacing.md,
  },
  sectionTitle: {
    ...typography.caption,
    color: colors.textTertiary,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.xs,
  },
  sectionContent: {
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: colors.surface,
  },
  menuIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: `${colors.primary}15`,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  menuTextContainer: {
    flex: 1,
  },
  menuTitle: {
    ...typography.body1,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 2,
  },
  menuDescription: {
    ...typography.caption,
    color: colors.textTertiary,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    marginTop: spacing.lg,
    marginHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.error,
  },
  logoutText: {
    ...typography.body1,
    fontWeight: '600',
    color: colors.error,
    marginLeft: spacing.sm,
  },
  versionText: {
    ...typography.caption,
    textAlign: 'center',
    color: colors.textTertiary,
    marginTop: spacing.lg,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalCloseButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  toast: {
    position: 'absolute',
    top: spacing.xl,
    left: spacing.md,
    right: spacing.md,
    zIndex: 1000,
    backgroundColor: colors.background,
    borderRadius: borderRadius.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
    borderWidth: 1,
    borderColor: colors.success,
  },
  toastContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
  },
  toastIconContainer: {
    marginRight: spacing.sm,
  },
  toastText: {
    ...typography.body1,
    color: colors.textPrimary,
    flex: 1,
  },
});
