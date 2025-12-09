/**
 * OnboardingScreen Component
 * 
 * Displays a single onboarding screen with illustration, title, and description.
 * Includes fade-in animation for content.
 * Supports both image sources and emoji fallbacks for illustrations.
 * Requirements: 1.3
 */

import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Dimensions,
  Image,
} from 'react-native';
import { colors, typography, spacing } from '../../theme';

const { width, height } = Dimensions.get('window');

/**
 * @typedef {Object} OnboardingScreenProps
 * @property {any} illustration - Image source (from require) or null
 * @property {string} illustrationEmoji - Fallback emoji for the illustration
 * @property {string} title - Screen title
 * @property {string} description - Screen description
 * @property {boolean} isActive - Whether this screen is currently visible
 */

/**
 * OnboardingScreen component displays onboarding content with animations
 * Supports image illustrations with emoji fallback
 * @param {OnboardingScreenProps} props
 */
const OnboardingScreen = ({ 
  illustration, 
  illustrationEmoji, 
  title, 
  description, 
  isActive = true 
}) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    if (isActive) {
      // Reset animations
      fadeAnim.setValue(0);
      slideAnim.setValue(30);

      // Start fade-in and slide-up animation
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [isActive, fadeAnim, slideAnim]);

  /**
   * Renders the illustration - either an image or emoji fallback
   */
  const renderIllustration = () => {
    if (illustration) {
      return (
        <Image 
          source={illustration} 
          style={styles.illustrationImage}
          resizeMode="contain"
        />
      );
    }
    // Fallback to emoji if no image provided
    return <Text style={styles.illustrationEmoji}>{illustrationEmoji}</Text>;
  };

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.content,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          },
        ]}
      >
        {/* Illustration */}
        <View style={styles.illustrationContainer}>
          {renderIllustration()}
        </View>

        {/* Title */}
        <Text style={styles.title}>{title}</Text>

        {/* Description */}
        <Text style={styles.description}>{description}</Text>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width,
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  content: {
    alignItems: 'center',
    maxWidth: 340,
  },
  illustrationContainer: {
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
    overflow: 'hidden',
  },
  illustrationImage: {
    width: 180,
    height: 180,
  },
  illustrationEmoji: {
    fontSize: 80,
  },
  title: {
    ...typography.h1,
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  description: {
    ...typography.body1,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
  },
});

export default OnboardingScreen;
