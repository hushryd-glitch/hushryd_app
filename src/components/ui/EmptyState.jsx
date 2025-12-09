/**
 * HushRyd Design System EmptyState Component
 * 
 * A component to display friendly empty states with illustration, title, message, and action.
 * Used when there's no data to display in lists or screens.
 * 
 * Requirements: 4.6
 */

import React from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { spacing } from '../../theme/spacing';
import Button from './Button';

/**
 * Default icons for common empty states
 */
const DEFAULT_ICONS = {
  search: 'search-outline',
  bookings: 'car-outline',
  notifications: 'notifications-outline',
  messages: 'chatbubble-outline',
  error: 'alert-circle-outline',
  default: 'folder-open-outline',
};

/**
 * EmptyState Component
 * 
 * @param {Object} props
 * @param {string|number} props.illustration - Image source for illustration
 * @param {string} props.icon - Ionicons icon name (used if no illustration)
 * @param {string} props.iconType - Preset icon type (search, bookings, notifications, etc.)
 * @param {string} props.title - Title text
 * @param {string} props.message - Description message
 * @param {string} props.actionLabel - Button label for action
 * @param {Function} props.onAction - Action button press handler
 * @param {Object} props.style - Additional container styles
 * @param {boolean} props.compact - Use compact layout
 */
const EmptyState = ({
  illustration,
  icon,
  iconType = 'default',
  title,
  message,
  actionLabel,
  onAction,
  style,
  compact = false,
}) => {
  const containerStyles = [
    styles.container,
    compact && styles.containerCompact,
    style,
  ];

  const iconName = icon || DEFAULT_ICONS[iconType] || DEFAULT_ICONS.default;

  return (
    <View style={containerStyles}>
      {/* Illustration or Icon */}
      {illustration ? (
        <Image
          source={typeof illustration === 'string' ? { uri: illustration } : illustration}
          style={[styles.illustration, compact && styles.illustrationCompact]}
          resizeMode="contain"
          accessibilityLabel="Empty state illustration"
        />
      ) : (
        <View style={[styles.iconContainer, compact && styles.iconContainerCompact]}>
          <Ionicons
            name={iconName}
            size={compact ? 48 : 64}
            color={colors.textTertiary}
          />
        </View>
      )}

      {/* Title */}
      {title && (
        <Text style={[styles.title, compact && styles.titleCompact]}>
          {title}
        </Text>
      )}

      {/* Message */}
      {message && (
        <Text style={[styles.message, compact && styles.messageCompact]}>
          {message}
        </Text>
      )}

      {/* Action Button */}
      {actionLabel && onAction && (
        <View style={styles.actionContainer}>
          <Button
            label={actionLabel}
            onPress={onAction}
            variant="primary"
            size={compact ? 'sm' : 'md'}
          />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  containerCompact: {
    padding: spacing.md,
  },
  illustration: {
    width: 200,
    height: 200,
    marginBottom: spacing.lg,
  },
  illustrationCompact: {
    width: 120,
    height: 120,
    marginBottom: spacing.md,
  },
  iconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  iconContainerCompact: {
    width: 80,
    height: 80,
    borderRadius: 40,
    marginBottom: spacing.md,
  },
  title: {
    ...typography.h3,
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  titleCompact: {
    ...typography.body1,
    fontWeight: '600',
  },
  message: {
    ...typography.body1,
    color: colors.textSecondary,
    textAlign: 'center',
    maxWidth: 280,
    marginBottom: spacing.lg,
  },
  messageCompact: {
    ...typography.body2,
    marginBottom: spacing.md,
  },
  actionContainer: {
    marginTop: spacing.sm,
  },
});

export default EmptyState;
