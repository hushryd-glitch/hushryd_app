/**
 * HushRyd Design System Skeleton Loader Component
 * 
 * A placeholder component with rectangle, circle, and text variants.
 * Includes subtle pulse animation for loading states.
 * 
 * Requirements: 4.5
 */

import React, { useEffect, useRef } from 'react';
import {
  View,
  Animated,
  StyleSheet,
} from 'react-native';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { borderRadius } from '../../theme/borderRadius';

/**
 * Skeleton Component
 * 
 * @param {Object} props
 * @param {number} props.width - Width of the skeleton
 * @param {number} props.height - Height of the skeleton
 * @param {'rectangle'|'circle'|'text'} props.variant - Skeleton shape variant
 * @param {Object} props.style - Additional styles
 * @param {boolean} props.animated - Enable pulse animation (default: true)
 */
const Skeleton = ({
  width = 100,
  height = 20,
  variant = 'rectangle',
  style,
  animated = true,
}) => {
  const pulseAnim = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    if (!animated) return;

    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.3,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    );

    pulse.start();

    return () => pulse.stop();
  }, [animated, pulseAnim]);

  const getVariantStyles = () => {
    switch (variant) {
      case 'circle':
        return {
          width: width,
          height: width, // Circle uses width for both dimensions
          borderRadius: width / 2,
        };
      case 'text':
        return {
          width: width,
          height: height || 16,
          borderRadius: borderRadius.sm,
        };
      case 'rectangle':
      default:
        return {
          width: width,
          height: height,
          borderRadius: borderRadius.md,
        };
    }
  };

  const skeletonStyles = [
    styles.skeleton,
    getVariantStyles(),
    style,
  ];

  return (
    <Animated.View
      style={[
        skeletonStyles,
        animated && { opacity: pulseAnim },
      ]}
    />
  );
};

/**
 * SkeletonGroup Component
 * 
 * A helper component to create common skeleton layouts
 * 
 * @param {Object} props
 * @param {'card'|'list-item'|'avatar-text'} props.type - Preset skeleton layout
 * @param {number} props.count - Number of items to render
 */
const SkeletonGroup = ({ type = 'list-item', count = 1 }) => {
  const renderItem = (index) => {
    switch (type) {
      case 'card':
        return (
          <View key={index} style={styles.cardSkeleton}>
            <Skeleton width="100%" height={120} variant="rectangle" />
            <View style={styles.cardContent}>
              <Skeleton width="70%" height={20} variant="text" />
              <Skeleton width="50%" height={16} variant="text" style={styles.mt8} />
              <Skeleton width="30%" height={14} variant="text" style={styles.mt8} />
            </View>
          </View>
        );
      case 'avatar-text':
        return (
          <View key={index} style={styles.avatarTextSkeleton}>
            <Skeleton width={48} height={48} variant="circle" />
            <View style={styles.avatarTextContent}>
              <Skeleton width={120} height={18} variant="text" />
              <Skeleton width={80} height={14} variant="text" style={styles.mt8} />
            </View>
          </View>
        );
      case 'list-item':
      default:
        return (
          <View key={index} style={styles.listItemSkeleton}>
            <Skeleton width={40} height={40} variant="circle" />
            <View style={styles.listItemContent}>
              <Skeleton width="80%" height={16} variant="text" />
              <Skeleton width="60%" height={14} variant="text" style={styles.mt8} />
            </View>
          </View>
        );
    }
  };

  return (
    <View>
      {Array.from({ length: count }, (_, index) => renderItem(index))}
    </View>
  );
};

const styles = StyleSheet.create({
  skeleton: {
    backgroundColor: colors.surface,
  },
  // Card skeleton styles
  cardSkeleton: {
    backgroundColor: colors.background,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    marginBottom: spacing.md,
  },
  cardContent: {
    padding: spacing.md,
  },
  // Avatar + text skeleton styles
  avatarTextSkeleton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
  },
  avatarTextContent: {
    marginLeft: spacing.md,
    flex: 1,
  },
  // List item skeleton styles
  listItemSkeleton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  listItemContent: {
    marginLeft: spacing.md,
    flex: 1,
  },
  // Utility styles
  mt8: {
    marginTop: spacing.sm,
  },
});

export { Skeleton, SkeletonGroup };
export default Skeleton;
