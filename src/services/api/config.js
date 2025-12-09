/**
 * API Configuration for HushRyd Mobile App
 */

import Constants from 'expo-constants';

// Get API URL from Expo config or environment
const getApiBaseUrl = () => {
  // Try Expo Constants first (from app.json extra or eas.json)
  const expoApiUrl = Constants.expoConfig?.extra?.apiBaseUrl;
  if (expoApiUrl) return expoApiUrl;
  
  // Try EXPO_PUBLIC_ prefixed env var (Expo SDK 49+)
  if (process.env.EXPO_PUBLIC_API_BASE_URL) {
    return process.env.EXPO_PUBLIC_API_BASE_URL;
  }
  
  // Fallback to production URL
  return 'https://hushryd-api.onrender.com/api';
};

// API Base URL
export const API_BASE_URL = getApiBaseUrl();

// Request timeout in milliseconds (30 seconds)
export const REQUEST_TIMEOUT = 30000;

// Maximum number of retry attempts for failed requests
export const MAX_RETRIES = 3;

// Retry delay base in milliseconds (exponential backoff)
export const RETRY_DELAY_BASE = 1000;
