/**
 * App Entry Point
 * 
 * Directly routes to the main app (tabs) - skipping onboarding and login.
 * Requirements: 1.1, 1.6
 */

import { Redirect } from 'expo-router';

export default function Index() {
  // Skip onboarding and login - go directly to home screen
  return <Redirect href="/(tabs)" />;
}
