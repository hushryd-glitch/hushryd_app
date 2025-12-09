/**
 * Onboarding Service Index
 * 
 * Exports onboarding-related services and data.
 * Requirements: 1.1, 1.3, 1.6
 */

export {
  hasCompletedOnboarding,
  completeOnboarding,
  resetOnboarding,
  ONBOARDING_STORAGE_KEY,
} from './onboardingService';

export { ONBOARDING_SCREENS, getOnboardingScreens } from './onboardingData';
