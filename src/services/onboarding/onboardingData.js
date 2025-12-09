/**
 * Onboarding Screen Data for HushRyd Mobile App
 * 
 * Defines the content for onboarding screens including
 * illustrations, titles, and descriptions.
 * Requirements: 1.1, 1.3
 */

/**
 * @typedef {Object} OnboardingScreen
 * @property {string} id - Unique identifier for the screen
 * @property {any} illustration - Image source for the illustration
 * @property {string} illustrationEmoji - Fallback emoji for the illustration
 * @property {string} title - Screen title
 * @property {string} description - Screen description
 */

/**
 * Onboarding screens configuration
 * 4 screens: Welcome, Find Ride, Share Journey, Safety
 * 
 * Note: SVG illustrations are available at assets/onboarding/
 * For React Native, use react-native-svg-transformer to load SVGs
 * or use the illustrationEmoji as a fallback
 */
export const ONBOARDING_SCREENS = [
  {
    id: 'welcome',
    illustration: null, // Will be set by component using require('../../../assets/onboarding/welcome.svg')
    illustrationEmoji: '🚗',
    title: 'Welcome to HushRyd',
    description: 'Your trusted companion for long-distance travel. Safe, affordable, and convenient.',
  },
  {
    id: 'search',
    illustration: null, // Will be set by component using require('../../../assets/onboarding/search.svg')
    illustrationEmoji: '🔍',
    title: 'Find Your Ride',
    description: 'Search for rides to your destination. Compare prices and choose the best option.',
  },
  {
    id: 'publish',
    illustration: null, // Will be set by component using require('../../../assets/onboarding/publish.svg')
    illustrationEmoji: '📤',
    title: 'Share Your Journey',
    description: 'Driving somewhere? Publish your trip and earn by sharing your ride.',
  },
  {
    id: 'safety',
    illustration: null, // Will be set by component using require('../../../assets/onboarding/safety.svg')
    illustrationEmoji: '🛡️',
    title: 'Travel Safely',
    description: 'Verified drivers, real-time tracking, and 24/7 support for peace of mind.',
  },
];

/**
 * Get all onboarding screens
 * @returns {OnboardingScreen[]} Array of onboarding screen objects
 */
export const getOnboardingScreens = () => {
  return ONBOARDING_SCREENS;
};

export default {
  ONBOARDING_SCREENS,
  getOnboardingScreens,
};
