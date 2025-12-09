# Onboarding Illustrations

This directory contains placeholder illustrations for the HushRyd mobile app onboarding screens.

## Files

| File | Screen | Description |
|------|--------|-------------|
| `welcome.svg` | Welcome to HushRyd | Car illustration representing the ride-sharing service |
| `search.svg` | Find Your Ride | Map with location pins showing search functionality |
| `publish.svg` | Share Your Journey | Car with passengers and earnings symbols |
| `safety.svg` | Travel Safely | Shield with verification and safety icons |

## Usage

These SVG files are placeholder illustrations. To use them in the app:

### Option 1: Convert to PNG (Recommended for Expo)
1. Convert SVG files to PNG format (300x300px recommended)
2. Replace the SVG files with PNG versions
3. Update `onboardingData.js` to use `require()` for the images

### Option 2: Use react-native-svg-transformer
1. Install `react-native-svg-transformer`
2. Configure `metro.config.js`
3. Import SVGs directly as React components

### Current Implementation
The app currently uses emoji fallbacks (`illustrationEmoji` field) when no image is provided.
This ensures the onboarding screens work without requiring image assets.

## Replacing Placeholders

When replacing with production illustrations:
1. Maintain 300x300px dimensions for consistency
2. Use the HushRyd brand colors (Primary: #FF6B00)
3. Keep illustrations simple and clear
4. Ensure good contrast on white backgrounds

## Color Palette
- Primary Orange: #FF6B00
- Background: #FFF5EB (light orange tint)
- Success Green: #28A745
- Info Blue: #17A2B8
- Text Dark: #333333
