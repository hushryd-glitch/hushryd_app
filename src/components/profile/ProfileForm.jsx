/**
 * Profile Form Component
 * 
 * Allows users to view and edit their profile information.
 * Requirements: 9.1, 9.2
 */

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Image,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { validateProfileName, validateEmail } from '../../services/profile/profileService';

/**
 * @typedef {Object} ProfileFormProps
 * @property {Object} profile - Current profile data
 * @property {Function} onSave - Callback when profile is saved
 * @property {Function} onPhotoChange - Callback when photo is changed
 * @property {boolean} [loading] - Whether form is in loading state
 * @property {boolean} [photoUploading] - Whether photo is uploading
 */

/**
 * Profile Form Component
 * @param {ProfileFormProps} props
 */
export default function ProfileForm({
  profile,
  onSave,
  onPhotoChange,
  loading = false,
  photoUploading = false,
}) {
  const [name, setName] = useState(profile?.name || '');
  const [email, setEmail] = useState(profile?.email || '');
  const [errors, setErrors] = useState({});
  const [isDirty, setIsDirty] = useState(false);

  const validateForm = useCallback(() => {
    const newErrors = {};

    if (name.trim() && !validateProfileName(name)) {
      newErrors.name = 'Name can only contain letters, spaces, hyphens, and apostrophes';
    }

    if (email.trim() && !validateEmail(email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [name, email]);

  const handleNameChange = useCallback((text) => {
    setName(text);
    setIsDirty(true);
    if (errors.name) {
      setErrors(prev => ({ ...prev, name: null }));
    }
  }, [errors.name]);

  const handleEmailChange = useCallback((text) => {
    setEmail(text);
    setIsDirty(true);
    if (errors.email) {
      setErrors(prev => ({ ...prev, email: null }));
    }
  }, [errors.email]);

  const handleSave = useCallback(async () => {
    if (!validateForm()) {
      return;
    }

    const updates = {};
    if (name.trim() !== (profile?.name || '')) {
      updates.name = name.trim();
    }
    if (email.trim() !== (profile?.email || '')) {
      updates.email = email.trim();
    }

    if (Object.keys(updates).length === 0) {
      Alert.alert('No Changes', 'No changes to save.');
      return;
    }

    try {
      await onSave(updates);
      setIsDirty(false);
    } catch (error) {
      Alert.alert('Error', error.message || 'Failed to save profile');
    }
  }, [name, email, profile, validateForm, onSave]);

  const handlePhotoPress = useCallback(async () => {
    Alert.alert(
      'Change Profile Photo',
      'Choose an option',
      [
        {
          text: 'Take Photo',
          onPress: async () => {
            const { status } = await ImagePicker.requestCameraPermissionsAsync();
            if (status !== 'granted') {
              Alert.alert('Permission Required', 'Camera permission is needed to take photos.');
              return;
            }

            const result = await ImagePicker.launchCameraAsync({
              mediaTypes: ['images'],
              allowsEditing: true,
              aspect: [1, 1],
              quality: 0.8,
            });

            if (!result.canceled && result.assets?.[0]) {
              onPhotoChange(result.assets[0]);
            }
          },
        },
        {
          text: 'Choose from Library',
          onPress: async () => {
            const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (status !== 'granted') {
              Alert.alert('Permission Required', 'Photo library permission is needed.');
              return;
            }

            const result = await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ['images'],
              allowsEditing: true,
              aspect: [1, 1],
              quality: 0.8,
            });

            if (!result.canceled && result.assets?.[0]) {
              onPhotoChange(result.assets[0]);
            }
          },
        },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  }, [onPhotoChange]);

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* Profile Photo */}
        <TouchableOpacity
          style={styles.photoContainer}
          onPress={handlePhotoPress}
          disabled={photoUploading}
          accessibilityLabel="Change profile photo"
          accessibilityRole="button"
        >
          {profile?.profilePhoto ? (
            <Image
              source={{ uri: profile.profilePhoto }}
              style={styles.photo}
            />
          ) : (
            <View style={styles.photoPlaceholder}>
              <Ionicons name="person" size={50} color="#999" />
            </View>
          )}
          {photoUploading ? (
            <View style={styles.photoOverlay}>
              <ActivityIndicator size="large" color="#FFF" />
            </View>
          ) : (
            <View style={styles.editBadge}>
              <Ionicons name="camera" size={16} color="#FFF" />
            </View>
          )}
        </TouchableOpacity>

        {/* Name Input */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Full Name</Text>
          <TextInput
            style={[styles.input, errors.name && styles.inputError]}
            value={name}
            onChangeText={handleNameChange}
            placeholder="Enter your full name"
            placeholderTextColor="#999"
            autoCapitalize="words"
            autoCorrect={false}
            editable={!loading}
            accessibilityLabel="Full name input"
          />
          {errors.name && (
            <Text style={styles.errorText}>{errors.name}</Text>
          )}
        </View>

        {/* Phone (Read-only) */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Phone Number</Text>
          <View style={styles.readOnlyInput}>
            <Text style={styles.readOnlyText}>
              {profile?.phone || 'Not set'}
            </Text>
            <Ionicons name="lock-closed" size={16} color="#999" />
          </View>
          <Text style={styles.helperText}>
            Phone number cannot be changed
          </Text>
        </View>

        {/* Email Input */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Email Address</Text>
          <TextInput
            style={[styles.input, errors.email && styles.inputError]}
            value={email}
            onChangeText={handleEmailChange}
            placeholder="Enter your email address"
            placeholderTextColor="#999"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            editable={!loading}
            accessibilityLabel="Email address input"
          />
          {errors.email && (
            <Text style={styles.errorText}>{errors.email}</Text>
          )}
        </View>

        {/* Save Button */}
        <TouchableOpacity
          style={[
            styles.saveButton,
            (!isDirty || loading) && styles.saveButtonDisabled,
          ]}
          onPress={handleSave}
          disabled={!isDirty || loading}
          accessibilityLabel="Save profile changes"
          accessibilityRole="button"
        >
          {loading ? (
            <ActivityIndicator size="small" color="#FFF" />
          ) : (
            <Text style={styles.saveButtonText}>Save Changes</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF',
  },
  scrollContent: {
    padding: 20,
  },
  photoContainer: {
    alignSelf: 'center',
    marginBottom: 24,
    position: 'relative',
  },
  photo: {
    width: 120,
    height: 120,
    borderRadius: 60,
  },
  photoPlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#F0F0F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 60,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  editBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FF6B35',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#FFF',
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#333',
    backgroundColor: '#FFF',
  },
  inputError: {
    borderColor: '#D32F2F',
  },
  readOnlyInput: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#F5F5F5',
  },
  readOnlyText: {
    fontSize: 16,
    color: '#666',
  },
  helperText: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
  },
  errorText: {
    fontSize: 12,
    color: '#D32F2F',
    marginTop: 4,
  },
  saveButton: {
    backgroundColor: '#FF6B35',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 12,
  },
  saveButtonDisabled: {
    backgroundColor: '#CCCCCC',
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
  },
});
