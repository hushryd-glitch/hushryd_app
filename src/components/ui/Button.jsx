/**
 * HushRyd Design System Button Component
 * 
 * A customizable button component with variants, sizes, loading and disabled states.
 * Follows the design system with orange (#FF6B00) primary color and 12px border radius.
 * Ensures minimum 44px touch target for accessibility.
 * 
 * Requirements: 4.2, 4.4, 5.5
 */

import React from 'react';
import {
  TouchableOpacity,
  Text,
  ActivityIndicator,
  StyleSheet,
  View,
} from 'react-native';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';

/**
 * Button variants configuration
 */
const VARIANTS = {
  primary: {
    backgroundColor: colors.primary,
    textColor: colors.textInverse,
    borderColor: colors.primary,
    pressedBackgroundColor: colors.primaryDark,
  },
  secondary: {
    backgroundColor: colors.surface,
    textColor: colors.textPrimary,
    borderColor: colors.border,
    pressedBackgroundColor: colors.border,
  },
  outline: {
    backgroundColor: colors.transparent,
    textColor: colors.primary,
    borderColor: colors.primary,
    pressedBackgroundColor: 'rgba(255, 107, 0, 0.1)',
  },
  ghost: {
    backgroundColor: colors.transparent,
    textColor: colors.primary,
    borderColor: colors.transparent,
    pressedBackgroundColor: 'rgba(255, 107, 0, 0.1)',
  },
};

/**
 * Button sizes configuration
 * All sizes ensure minimum 44px touch target (Requirements: 5.5)
 */
const SIZES = {
  sm: {
    height: 44, // Minimum touch target
    paddingHorizontal: spacing.md,
    fontSize: 14,
  },
  md: {
    height: 48,
    paddingHorizontal: spacing.lg,
    fontSize: 16,
  },
  lg: {
    height: 56,
    paddingHorizontal: spacing.xl,
    fontSize: 18,
  },
};

/**
 * Button Component
 * 
 * @param {Object} props
 * @param {'primary'|'secondary'|'outline'|'ghost'} props.variant - Button style variant
 * @param {'sm'|'md'|'lg'} props.size - Button size
 * @param {boolean} props.loading - Show loading indicator
 * @param {boolean} props.disabled - Disable button interactions
 * @param {string} props.label - Button text
 * @param {Function} props.onPress - Press handler
 * @param {Object} props.style - Additional container styles
 * @param {Object} props.textStyle - Additional text styles
 * @param {React.ReactNode} props.leftIcon - Icon to show on the left
 * @param {React.ReactNode} props.rightIcon - Icon to show on the right
 * @param {boolean} props.fullWidth - Make button full width
 * @param {string} props.accessibilityLabel - Accessibility label
 */
const Button = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  label,
  onPress,
  style,
  textStyle,
  leftIcon,
  rightIcon,
  fullWidth = false,
  accessibilityLabel,
  ...props
}) => {
  const variantStyles = VARIANTS[variant] || VARIANTS.primary;
  const sizeStyles = SIZES[size] || SIZES.md;
  
  const isDisabled = disabled || loading;
  
  const buttonStyles = [
    styles.button,
    {
      backgroundColor: variantStyles.backgroundColor,
      borderColor: variantStyles.borderColor,
      height: sizeStyles.height,
      paddingHorizontal: sizeStyles.paddingHorizontal,
    },
    fullWidth && styles.fullWidth,
    isDisabled && styles.disabled,
    style,
  ];
  
  const labelStyles = [
    styles.label,
    {
      color: variantStyles.textColor,
      fontSize: sizeStyles.fontSize,
    },
    isDisabled && styles.disabledText,
    textStyle,
  ];

  return (
    <TouchableOpacity
      style={buttonStyles}
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.7}
      accessibilityLabel={accessibilityLabel || label}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled }}
      {...props}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variantStyles.textColor}
        />
      ) : (
        <View style={styles.content}>
          {leftIcon && <View style={styles.leftIcon}>{leftIcon}</View>}
          <Text style={labelStyles}>{label}</Text>
          {rightIcon && <View style={styles.rightIcon}>{rightIcon}</View>}
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: borderRadius.lg, // 12px as per Requirements: 4.4
    borderWidth: 1,
    minHeight: 44, // Minimum touch target (Requirements: 5.5)
  },
  fullWidth: {
    width: '100%',
  },
  disabled: {
    opacity: 0.5,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontWeight: typography.button.fontWeight,
    textAlign: 'center',
  },
  disabledText: {
    opacity: 0.7,
  },
  leftIcon: {
    marginRight: spacing.sm,
  },
  rightIcon: {
    marginLeft: spacing.sm,
  },
});

export default Button;
