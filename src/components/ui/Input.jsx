/**
 * HushRyd Design System Input Component
 * 
 * A customizable text input component with label, placeholder, and error states.
 * Supports text, phone, email, and password input types.
 * Follows the design system with consistent styling and border focus color.
 * 
 * Requirements: 4.3, 4.4
 */

import React, { useState } from 'react';
import {
  View,
  TextInput,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';

/**
 * Input type configurations
 */
const INPUT_TYPES = {
  text: {
    keyboardType: 'default',
    autoCapitalize: 'sentences',
    secureTextEntry: false,
  },
  phone: {
    keyboardType: 'phone-pad',
    autoCapitalize: 'none',
    secureTextEntry: false,
  },
  email: {
    keyboardType: 'email-address',
    autoCapitalize: 'none',
    secureTextEntry: false,
  },
  password: {
    keyboardType: 'default',
    autoCapitalize: 'none',
    secureTextEntry: true,
  },
};

/**
 * Input Component
 * 
 * @param {Object} props
 * @param {string} props.label - Input label text
 * @param {string} props.placeholder - Placeholder text
 * @param {string} props.value - Input value
 * @param {Function} props.onChangeText - Text change handler
 * @param {'text'|'phone'|'email'|'password'} props.type - Input type
 * @param {string} props.error - Error message to display
 * @param {boolean} props.disabled - Disable input interactions
 * @param {Object} props.style - Additional container styles
 * @param {Object} props.inputStyle - Additional input styles
 * @param {React.ReactNode} props.leftIcon - Icon to show on the left
 * @param {React.ReactNode} props.rightIcon - Icon to show on the right
 * @param {string} props.accessibilityLabel - Accessibility label
 * @param {boolean} props.required - Show required indicator
 * @param {string} props.hint - Hint text below input
 */
const Input = ({
  label,
  placeholder,
  value,
  onChangeText,
  type = 'text',
  error,
  disabled = false,
  style,
  inputStyle,
  leftIcon,
  rightIcon,
  accessibilityLabel,
  required = false,
  hint,
  ...props
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  
  const typeConfig = INPUT_TYPES[type] || INPUT_TYPES.text;
  const isPassword = type === 'password';
  
  const containerStyles = [
    styles.container,
    style,
  ];
  
  const inputContainerStyles = [
    styles.inputContainer,
    isFocused && styles.inputContainerFocused,
    error && styles.inputContainerError,
    disabled && styles.inputContainerDisabled,
  ];
  
  const inputStyles = [
    styles.input,
    leftIcon && styles.inputWithLeftIcon,
    (rightIcon || isPassword) && styles.inputWithRightIcon,
    disabled && styles.inputDisabled,
    inputStyle,
  ];

  const handleFocus = () => setIsFocused(true);
  const handleBlur = () => setIsFocused(false);
  const togglePasswordVisibility = () => setShowPassword(!showPassword);

  return (
    <View style={containerStyles}>
      {label && (
        <View style={styles.labelContainer}>
          <Text style={styles.label}>
            {label}
            {required && <Text style={styles.required}> *</Text>}
          </Text>
        </View>
      )}
      
      <View style={inputContainerStyles}>
        {leftIcon && <View style={styles.leftIcon}>{leftIcon}</View>}
        
        <TextInput
          style={inputStyles}
          placeholder={placeholder}
          placeholderTextColor={colors.textTertiary}
          value={value}
          onChangeText={onChangeText}
          onFocus={handleFocus}
          onBlur={handleBlur}
          editable={!disabled}
          keyboardType={typeConfig.keyboardType}
          autoCapitalize={typeConfig.autoCapitalize}
          secureTextEntry={isPassword && !showPassword}
          accessibilityLabel={accessibilityLabel || label}
          accessibilityState={{ disabled }}
          {...props}
        />
        
        {isPassword && (
          <TouchableOpacity
            style={styles.rightIcon}
            onPress={togglePasswordVisibility}
            accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
          >
            <Ionicons
              name={showPassword ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color={colors.textSecondary}
            />
          </TouchableOpacity>
        )}
        
        {rightIcon && !isPassword && (
          <View style={styles.rightIcon}>{rightIcon}</View>
        )}
      </View>
      
      {hint && !error && (
        <Text style={styles.hint}>{hint}</Text>
      )}
      
      {error && (
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle" size={14} color={colors.error} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.md,
  },
  labelContainer: {
    flexDirection: 'row',
    marginBottom: spacing.xs,
  },
  label: {
    ...typography.label,
    color: colors.textPrimary,
  },
  required: {
    color: colors.error,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md, // 8px as per Requirements: 4.4
    minHeight: 48,
  },
  inputContainerFocused: {
    borderColor: colors.borderFocus, // Orange focus color
    borderWidth: 2,
  },
  inputContainerError: {
    borderColor: colors.error,
  },
  inputContainerDisabled: {
    backgroundColor: colors.surface,
    opacity: 0.6,
  },
  input: {
    flex: 1,
    ...typography.body1,
    color: colors.textPrimary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    minHeight: 46,
  },
  inputWithLeftIcon: {
    paddingLeft: spacing.xs,
  },
  inputWithRightIcon: {
    paddingRight: spacing.xs,
  },
  inputDisabled: {
    color: colors.textTertiary,
  },
  leftIcon: {
    paddingLeft: spacing.md,
  },
  rightIcon: {
    paddingRight: spacing.md,
  },
  hint: {
    ...typography.caption,
    color: colors.textTertiary,
    marginTop: spacing.xs,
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
});

export default Input;
