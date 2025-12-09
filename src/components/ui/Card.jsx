/**
 * HushRyd Design System Card Component
 * 
 * A container component with elevated and flat variants.
 * Applies 8px border radius and shadow effects for elevated cards.
 * Supports onPress for touchable cards.
 * 
 * Requirements: 4.4
 */

import React from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from 'react-native';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';

/**
 * Card Component
 * 
 * @param {Object} props
 * @param {boolean} props.elevated - Apply shadow/elevation effect
 * @param {Function} props.onPress - Press handler (makes card touchable)
 * @param {React.ReactNode} props.children - Card content
 * @param {Object} props.style - Additional container styles
 * @param {string} props.accessibilityLabel - Accessibility label
 * @param {boolean} props.disabled - Disable touch interactions
 * @param {number} props.padding - Custom padding (defaults to spacing.md)
 */
const Card = ({
  elevated = true,
  onPress,
  children,
  style,
  accessibilityLabel,
  disabled = false,
  padding,
  ...props
}) => {
  const cardStyles = [
    styles.card,
    elevated && styles.elevated,
    { padding: padding !== undefined ? padding : spacing.md },
    style,
  ];

  // If onPress is provided, render as TouchableOpacity
  if (onPress) {
    return (
      <TouchableOpacity
        style={cardStyles}
        onPress={onPress}
        disabled={disabled}
        activeOpacity={0.7}
        accessibilityLabel={accessibilityLabel}
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        {...props}
      >
        {children}
      </TouchableOpacity>
    );
  }

  // Otherwise, render as a simple View
  return (
    <View
      style={cardStyles}
      accessibilityLabel={accessibilityLabel}
      {...props}
    >
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.background,
    borderRadius: borderRadius.md, // 8px as per Requirements: 4.4
    overflow: 'hidden',
  },
  elevated: {
    ...Platform.select({
      ios: {
        shadowColor: colors.black,
        shadowOffset: {
          width: 0,
          height: 2,
        },
        shadowOpacity: 0.1,
        shadowRadius: 4,
      },
      android: {
        elevation: 3,
      },
    }),
    borderWidth: 1,
    borderColor: colors.border,
  },
});

export default Card;
