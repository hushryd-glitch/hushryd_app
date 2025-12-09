/**
 * Onboarding Layout
 * 
 * Layout wrapper for onboarding screens.
 * Requirements: 1.1
 */

import { Stack } from 'expo-router';

export default function OnboardingLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
    </Stack>
  );
}
