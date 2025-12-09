/**
 * RegistrationForm Component
 * 
 * Multi-step form for driver registration with personal details.
 * Requirements: 4.1
 */

import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';

/**
 * @typedef {Object} PersonalDetails
 * @property {string} name - Full name
 * @property {string} phone - Phone number
 * @property {string} email - Email address
 * @property {string} address - Complete address
 * @property {string} licenseNumber - Driving license number
 * @property {string} licenseExpiry - License expiry date (YYYY-MM-DD)
 */

/**
 * @typedef {Object} RegistrationFormProps
 * @property {Function} onSubmit - Callback when form is submitted
 * @property {boolean} [loading] - Loading state
 * @property {string} [error] - Error message to display
 * @property {number} [currentStep] - Current step (1-3)
 * @property {PersonalDetails} [initialData] - Initial form data
 */

const STEPS = [
  { id: 1, title: 'Personal Details', description: 'Enter your basic information' },
  { id: 2, title: 'Vehicle Details', description: 'Add your vehicle information' },
  { id: 3, title: 'Documents', description: 'Upload required documents' },
];

/**
 * Validates phone number (Indian format)
 * @param {string} phone 
 * @returns {boolean}
 */
const isValidPhone = (phone) => {
  const phonePattern = /^(\+91)?[6-9]\d{9}$/;
  return phonePattern.test(phone.trim());
};

/**
 * Validates email address
 * @param {string} email 
 * @returns {boolean}
 */
const isValidEmail = (email) => {
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailPattern.test(email.trim());
};

/**
 * Validates license expiry date is in the future
 * @param {string} dateStr - Date string in YYYY-MM-DD format
 * @returns {boolean}
 */
const isValidExpiryDate = (dateStr) => {
  if (!dateStr) return false;
  const expiryDate = new Date(dateStr);
  return expiryDate > new Date();
};


/**
 * RegistrationForm component for driver onboarding
 * @param {RegistrationFormProps} props
 */
export default function RegistrationForm({ 
  onSubmit, 
  loading = false, 
  error = '',
  currentStep = 1,
  initialData = {}
}) {
  const [formData, setFormData] = useState({
    name: initialData.name || '',
    phone: initialData.phone || '',
    email: initialData.email || '',
    address: initialData.address || '',
    licenseNumber: initialData.licenseNumber || '',
    licenseExpiry: initialData.licenseExpiry || '',
  });
  const [validationError, setValidationError] = useState('');

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setValidationError('');
  };

  const validateForm = () => {
    const { name, phone, email, address, licenseNumber, licenseExpiry } = formData;

    if (!name.trim() || name.trim().length < 2) {
      setValidationError('Name must be at least 2 characters');
      return false;
    }

    if (!isValidPhone(phone)) {
      setValidationError('Please enter a valid Indian mobile number');
      return false;
    }

    if (!isValidEmail(email)) {
      setValidationError('Please enter a valid email address');
      return false;
    }

    if (!address.trim() || address.trim().length < 10) {
      setValidationError('Please provide a complete address (minimum 10 characters)');
      return false;
    }

    if (!licenseNumber.trim() || licenseNumber.trim().length < 5) {
      setValidationError('Please enter a valid license number');
      return false;
    }

    if (!isValidExpiryDate(licenseExpiry)) {
      setValidationError('License expiry date must be in the future');
      return false;
    }

    return true;
  };

  const handleSubmit = () => {
    if (loading) return;
    
    if (!validateForm()) return;

    onSubmit(formData);
  };

  const displayError = error || validationError;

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
        {/* Progress Indicator */}
        <View style={styles.progressContainer}>
          <View style={styles.progressHeader}>
            <Text style={styles.stepText}>Step {currentStep} of {STEPS.length}</Text>
            <Text style={styles.stepTitle}>{STEPS[currentStep - 1]?.title}</Text>
          </View>
          <View style={styles.progressBar}>
            <View 
              style={[
                styles.progressFill, 
                { width: `${(currentStep / STEPS.length) * 100}%` }
              ]} 
            />
          </View>
        </View>

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Become a Driver</Text>
          <Text style={styles.subtitle}>Enter your personal information</Text>
        </View>

        {/* Error Display */}
        {displayError ? (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{displayError}</Text>
          </View>
        ) : null}

        {/* Form Fields */}
        <View style={styles.form}>
          {/* Full Name */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Full Name *</Text>
            <TextInput
              style={styles.input}
              value={formData.name}
              onChangeText={(value) => handleInputChange('name', value)}
              placeholder="Enter your full name"
              placeholderTextColor="#999"
              autoCapitalize="words"
              accessibilityLabel="Full name input"
            />
          </View>

          {/* Phone Number */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Phone Number *</Text>
            <TextInput
              style={styles.input}
              value={formData.phone}
              onChangeText={(value) => handleInputChange('phone', value)}
              placeholder="+91 9876543210"
              placeholderTextColor="#999"
              keyboardType="phone-pad"
              accessibilityLabel="Phone number input"
            />
          </View>

          {/* Email Address */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Email Address *</Text>
            <TextInput
              style={styles.input}
              value={formData.email}
              onChangeText={(value) => handleInputChange('email', value)}
              placeholder="your.email@example.com"
              placeholderTextColor="#999"
              keyboardType="email-address"
              autoCapitalize="none"
              accessibilityLabel="Email address input"
            />
          </View>

          {/* Complete Address */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Complete Address *</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={formData.address}
              onChangeText={(value) => handleInputChange('address', value)}
              placeholder="Enter your complete address"
              placeholderTextColor="#999"
              multiline
              numberOfLines={3}
              textAlignVertical="top"
              accessibilityLabel="Complete address input"
            />
          </View>

          {/* Driving License Number */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Driving License Number *</Text>
            <TextInput
              style={styles.input}
              value={formData.licenseNumber}
              onChangeText={(value) => handleInputChange('licenseNumber', value)}
              placeholder="DL-1234567890"
              placeholderTextColor="#999"
              autoCapitalize="characters"
              accessibilityLabel="Driving license number input"
            />
          </View>

          {/* License Expiry Date */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>License Expiry Date *</Text>
            <TextInput
              style={styles.input}
              value={formData.licenseExpiry}
              onChangeText={(value) => handleInputChange('licenseExpiry', value)}
              placeholder="YYYY-MM-DD"
              placeholderTextColor="#999"
              accessibilityLabel="License expiry date input"
            />
            <Text style={styles.hint}>Format: YYYY-MM-DD (e.g., 2025-12-31)</Text>
          </View>
        </View>

        {/* Submit Button */}
        <TouchableOpacity
          style={[styles.submitButton, loading && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={loading}
          accessibilityLabel="Continue to vehicle details"
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.submitButtonText}>Continue to Vehicle Details</Text>
          )}
        </TouchableOpacity>

        {/* Footer Link */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>Already registered as a driver?</Text>
          <TouchableOpacity accessibilityLabel="Go to dashboard">
            <Text style={styles.footerLink}>Go to Dashboard</Text>
          </TouchableOpacity>
        </View>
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
  progressContainer: {
    marginBottom: 24,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  stepText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  stepTitle: {
    fontSize: 14,
    color: '#666',
  },
  progressBar: {
    height: 8,
    backgroundColor: '#e0e0e0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#007AFF',
    borderRadius: 4,
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
  },
  errorContainer: {
    backgroundColor: '#fee2e2',
    borderWidth: 1,
    borderColor: '#ef4444',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  errorText: {
    color: '#dc2626',
    fontSize: 14,
  },
  form: {
    marginBottom: 24,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#333',
  },
  textArea: {
    minHeight: 80,
    paddingTop: 12,
  },
  hint: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
  },
  submitButton: {
    backgroundColor: '#007AFF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  submitButtonDisabled: {
    backgroundColor: '#ccc',
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  footer: {
    alignItems: 'center',
  },
  footerText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  footerLink: {
    fontSize: 14,
    fontWeight: '600',
    color: '#007AFF',
  },
});
