/**
 * Enhanced Phone Input Component for HushRyd Mobile App
 * 
 * Provides phone number input with country code selection.
 * Features:
 * - Country code selector with Indian flag (+91) as default
 * - New design system styling with orange accents
 * - Validation integration
 * 
 * Requirements: 2.1
 */

import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Modal,
  FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';

// Common country codes with India as first/default
const COUNTRY_CODES = [
  { code: '+91', country: 'India', flag: '🇮🇳' },
  { code: '+1', country: 'USA', flag: '🇺🇸' },
  { code: '+44', country: 'UK', flag: '🇬🇧' },
  { code: '+971', country: 'UAE', flag: '🇦🇪' },
  { code: '+65', country: 'Singapore', flag: '🇸🇬' },
  { code: '+61', country: 'Australia', flag: '🇦🇺' },
  { code: '+49', country: 'Germany', flag: '🇩🇪' },
  { code: '+33', country: 'France', flag: '🇫🇷' },
  { code: '+81', country: 'Japan', flag: '🇯🇵' },
  { code: '+86', country: 'China', flag: '🇨🇳' },
  { code: '+82', country: 'South Korea', flag: '🇰🇷' },
  { code: '+7', country: 'Russia', flag: '🇷🇺' },
  { code: '+55', country: 'Brazil', flag: '🇧🇷' },
  { code: '+27', country: 'South Africa', flag: '🇿🇦' },
];

/**
 * @typedef {Object} PhoneInputProps
 * @property {string} value - Current phone number value
 * @property {Function} onChangeText - Callback when phone number changes
 * @property {string} [countryCode] - Selected country code
 * @property {Function} [onCountryCodeChange] - Callback when country code changes
 * @property {string} [error] - Error message to display
 * @property {boolean} [disabled] - Whether input is disabled
 * @property {string} [placeholder] - Placeholder text
 * @property {string} [label] - Label text above input
 */

/**
 * Enhanced phone input component with country code selector
 * @param {PhoneInputProps} props
 */
export default function PhoneInput({
  value,
  onChangeText,
  countryCode = '+91',
  onCountryCodeChange,
  error,
  disabled = false,
  placeholder = 'Enter 10-digit number',
  label,
}) {
  const [showCountryPicker, setShowCountryPicker] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef(null);

  const selectedCountry = COUNTRY_CODES.find(c => c.code === countryCode) || COUNTRY_CODES[0];

  const handlePhoneChange = (text) => {
    // Only allow digits
    const cleaned = text.replace(/[^0-9]/g, '');
    // Limit to 10 digits for Indian numbers
    const limited = cleaned.slice(0, 10);
    onChangeText(limited);
  };

  const handleCountrySelect = (country) => {
    onCountryCodeChange?.(country.code);
    setShowCountryPicker(false);
    inputRef.current?.focus();
  };

  const handleFocus = () => setIsFocused(true);
  const handleBlur = () => setIsFocused(false);

  const renderCountryItem = ({ item }) => (
    <TouchableOpacity
      style={styles.countryItem}
      onPress={() => handleCountrySelect(item)}
      accessibilityLabel={`Select ${item.country}`}
      accessibilityRole="button"
    >
      <Text style={styles.countryFlag}>{item.flag}</Text>
      <Text style={styles.countryName}>{item.country}</Text>
      <Text style={styles.countryCode}>{item.code}</Text>
      {item.code === countryCode && (
        <Ionicons name="checkmark" size={20} color={colors.primary} />
      )}
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {label && (
        <Text style={styles.label}>{label}</Text>
      )}
      
      <View style={[
        styles.inputContainer,
        isFocused && styles.inputContainerFocused,
        error && styles.inputError,
        disabled && styles.inputDisabled
      ]}>
        <TouchableOpacity
          style={styles.countrySelector}
          onPress={() => !disabled && setShowCountryPicker(true)}
          disabled={disabled}
          accessibilityLabel={`Country code ${selectedCountry.code}, ${selectedCountry.country}. Tap to change.`}
          accessibilityRole="button"
        >
          <Text style={styles.flag}>{selectedCountry.flag}</Text>
          <Text style={styles.code}>{selectedCountry.code}</Text>
          <Ionicons 
            name="chevron-down" 
            size={16} 
            color={colors.textSecondary} 
            style={styles.chevron}
          />
        </TouchableOpacity>

        <View style={styles.divider} />

        <TextInput
          ref={inputRef}
          style={styles.input}
          value={value}
          onChangeText={handlePhoneChange}
          onFocus={handleFocus}
          onBlur={handleBlur}
          placeholder={placeholder}
          placeholderTextColor={colors.textTertiary}
          keyboardType="phone-pad"
          maxLength={10}
          editable={!disabled}
          accessibilityLabel="Phone number input"
          accessibilityHint="Enter your 10-digit phone number"
        />
      </View>

      {error && (
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle" size={14} color={colors.error} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      <Modal
        visible={showCountryPicker}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowCountryPicker(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity 
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setShowCountryPicker(false)}
          />
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View style={styles.modalHandle} />
              <Text style={styles.modalTitle}>Select Country</Text>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setShowCountryPicker(false)}
                accessibilityLabel="Close country picker"
                accessibilityRole="button"
              >
                <Ionicons name="close" size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <FlatList
              data={COUNTRY_CODES}
              renderItem={renderCountryItem}
              keyExtractor={(item) => item.code}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.countryList}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  label: {
    ...typography.body2,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.background,
    overflow: 'hidden',
    minHeight: 56,
  },
  inputContainerFocused: {
    borderColor: colors.primary,
    borderWidth: 2,
  },
  inputError: {
    borderColor: colors.error,
  },
  inputDisabled: {
    backgroundColor: colors.surface,
    opacity: 0.6,
  },
  countrySelector: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    minHeight: 54,
  },
  flag: {
    fontSize: 22,
    marginRight: spacing.xs,
  },
  code: {
    ...typography.body1,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  chevron: {
    marginLeft: spacing.xs,
  },
  divider: {
    width: 1,
    height: 32,
    backgroundColor: colors.border,
  },
  input: {
    flex: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    ...typography.body1,
    color: colors.textPrimary,
    minHeight: 54,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  errorText: {
    ...typography.caption,
    color: colors.error,
    marginLeft: spacing.xs,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.overlay,
  },
  modalContent: {
    backgroundColor: colors.background,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    maxHeight: '70%',
    paddingBottom: spacing.xl,
  },
  modalHeader: {
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalHandle: {
    width: 40,
    height: 4,
    backgroundColor: colors.border,
    borderRadius: 2,
    marginBottom: spacing.sm,
  },
  modalTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  closeButton: {
    position: 'absolute',
    right: spacing.md,
    top: spacing.md,
    padding: spacing.xs,
  },
  countryList: {
    paddingHorizontal: spacing.md,
  },
  countryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  countryFlag: {
    fontSize: 28,
    marginRight: spacing.md,
  },
  countryName: {
    flex: 1,
    ...typography.body1,
    color: colors.textPrimary,
  },
  countryCode: {
    ...typography.body2,
    color: colors.textSecondary,
    marginRight: spacing.sm,
  },
});
