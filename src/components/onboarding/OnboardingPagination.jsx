/**
 * OnboardingPagination Component
 * 
 * Displays pagination dots indicating current screen position in onboarding flow.
 * Requirements: 1.1
 */

import React from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import { colors, spacing } from '../../theme';

/**
 * @typedef {Object} OnboardingPaginationProps
 * @property {number} totalScreens - Total number of onboarding screens
 * @property {number} currentIndex - Current active screen index (0-based)
 * @property {Animated.Value} scrollX - Animated scroll position for smooth transitions
 * @property {number} screenWidth - Width of each screen for calculating position
 */

/**
 * OnboardingPagination component shows dots for navigation
 * @param {OnboardingPaginationProps} props
 */
const OnboardingPagination = ({ 
  totalScreens, 
  currentIndex, 
  scrollX,
  screenWidth,
}) => {
  return (
    <View style={styles.container}>
      {Array.from({ length: totalScreens }).map((_, index) => {
        // Calculate animated dot width based on scroll position
        const inputRange = [
          (index - 1) * screenWidth,
          index * screenWidth,
          (index + 1) * screenWidth,
        ];

        const dotWidth = scrollX
          ? scrollX.interpolate({
              inputRange,
              outputRange: [8, 24, 8],
              extrapolate: 'clamp',
            })
          : index === currentIndex ? 24 : 8;

        const opacity = scrollX
          ? scrollX.interpolate({
              inputRange,
              outputRange: [0.4, 1, 0.4],
              extrapolate: 'clamp',
            })
          : index === currentIndex ? 1 : 0.4;

        const backgroundColor = scrollX
          ? scrollX.interpolate({
              inputRange,
              outputRange: [colors.border, colors.primary, colors.border],
              extrapolate: 'clamp',
            })
          : index === currentIndex ? colors.primary : colors.border;

        return (
          <Animated.View
            key={index}
            style={[
              styles.dot,
              {
                width: dotWidth,
                opacity,
                backgroundColor,
              },
            ]}
          />
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
  },
  dot: {
    height: 8,
    borderRadius: 4,
    marginHorizontal: 4,
  },
});

export default OnboardingPagination;
