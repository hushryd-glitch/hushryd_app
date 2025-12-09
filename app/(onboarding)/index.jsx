/**
 * Onboarding Flow Screen
 * 
 * Main onboarding screen with horizontal swipe navigation.
 * Implements slide animation with 300ms duration.
 * Requirements: 1.1, 1.2, 1.4, 1.5
 */

import React, { useRef, useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  Dimensions,
  TouchableOpacity,
  Text,
  Animated,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { OnboardingScreen, OnboardingPagination } from '../../src/components/onboarding';
import { ONBOARDING_SCREENS, completeOnboarding } from '../../src/services/onboarding';
import { colors, typography, spacing, borderRadius } from '../../src/theme';

const { width } = Dimensions.get('window');

export default function OnboardingFlow() {
  const router = useRouter();
  const flatListRef = useRef(null);
  const scrollX = useRef(new Animated.Value(0)).current;
  const [currentIndex, setCurrentIndex] = useState(0);

  const isLastScreen = currentIndex === ONBOARDING_SCREENS.length - 1;

  // Handle scroll end to update current index
  const onViewableItemsChanged = useCallback(({ viewableItems }) => {
    if (viewableItems.length > 0) {
      setCurrentIndex(viewableItems[0].index);
    }
  }, []);

  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 50,
  }).current;

  // Navigate to next screen or complete onboarding
  const handleNext = useCallback(async () => {
    if (isLastScreen) {
      await completeOnboarding();
      router.replace('/(tabs)');
    } else {
      flatListRef.current?.scrollToIndex({
        index: currentIndex + 1,
        animated: true,
      });
    }
  }, [currentIndex, isLastScreen, router]);

  // Skip onboarding and go to home
  const handleSkip = useCallback(async () => {
    await completeOnboarding();
    router.replace('/(tabs)');
  }, [router]);

  // Render individual onboarding screen
  const renderItem = useCallback(({ item, index }) => (
    <OnboardingScreen
      illustration={item.illustration}
      illustrationEmoji={item.illustrationEmoji}
      title={item.title}
      description={item.description}
      isActive={index === currentIndex}
    />
  ), [currentIndex]);

  const keyExtractor = useCallback((item) => item.id, []);

  return (
    <SafeAreaView style={styles.container}>
      {/* Skip button - hidden on last screen */}
      {!isLastScreen && (
        <TouchableOpacity
          style={styles.skipButton}
          onPress={handleSkip}
          accessibilityLabel="Skip onboarding"
          accessibilityRole="button"
        >
          <Text style={styles.skipText}>Skip</Text>
        </TouchableOpacity>
      )}

      {/* Onboarding screens */}
      <FlatList
        ref={flatListRef}
        data={ONBOARDING_SCREENS}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        bounces={false}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { x: scrollX } } }],
          { useNativeDriver: false }
        )}
        scrollEventThrottle={16}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        decelerationRate="fast"
        snapToInterval={width}
        snapToAlignment="center"
        getItemLayout={(_, index) => ({
          length: width,
          offset: width * index,
          index,
        })}
      />

      {/* Bottom section with pagination and button */}
      <View style={styles.bottomSection}>
        <OnboardingPagination
          totalScreens={ONBOARDING_SCREENS.length}
          currentIndex={currentIndex}
          scrollX={scrollX}
          screenWidth={width}
        />

        <TouchableOpacity
          style={styles.nextButton}
          onPress={handleNext}
          accessibilityLabel={isLastScreen ? 'Get Started' : 'Next'}
          accessibilityRole="button"
        >
          <Text style={styles.nextButtonText}>
            {isLastScreen ? 'Get Started' : 'Next'}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  skipButton: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.lg,
    zIndex: 10,
    padding: spacing.sm,
  },
  skipText: {
    ...typography.body1,
    color: colors.textSecondary,
  },
  bottomSection: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
  },
  nextButton: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    marginTop: spacing.lg,
    minHeight: 48,
  },
  nextButtonText: {
    ...typography.button,
    color: colors.textInverse,
  },
});
