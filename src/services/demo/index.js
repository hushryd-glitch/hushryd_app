/**
 * Demo Services Index
 * 
 * Exports all demo mode related services and provides initialization.
 * Requirements: 1.1, 1.3
 */

import { isDemoMode, getConfig } from './demoConfig';
import { registerAllHandlers } from './handlers';
import { seedDemoData, isDataSeeded } from './seedData';

export * from './demoConfig';
export { default as demoConfig } from './demoConfig';
export * from './demoStateManager';
export { default as demoStateManager } from './demoStateManager';

// Mock data generators
export * from './mockData';
export { default as mockData } from './mockData';

// Mock API interceptor
export * from './mockApiInterceptor';
export { default as mockApiInterceptor } from './mockApiInterceptor';

// Handlers
export * from './handlers';
export { default as handlers } from './handlers';

// Fare calculation
export * from './fareCalculation';
export { default as fareCalculation } from './fareCalculation';

// Error scenarios
export * from './errorScenarios';
export { default as errorScenarios } from './errorScenarios';

// Seed data
export * from './seedData';
export { default as seedData } from './seedData';

// Track if handlers have been registered
let handlersRegistered = false;

/**
 * Initialize demo mode
 * Registers all mock handlers if demo mode is enabled
 * Should be called once during app startup
 * Requirements: 1.1
 * 
 * @returns {Promise<Object>} Demo mode configuration
 */
export const initializeDemoMode = async () => {
  const config = await getConfig();
  
  // Register handlers once (they check demo mode on each request)
  if (!handlersRegistered) {
    registerAllHandlers();
    handlersRegistered = true;
  }
  
  if (config.enabled) {
    console.log('[Demo Mode] Initialized with role:', config.userRole);
    
    // Seed data if not already seeded
    if (!isDataSeeded()) {
      await seedDemoData();
    }
  }
  
  return config;
};

/**
 * Check if demo mode handlers are registered
 * @returns {boolean}
 */
export const areHandlersRegistered = () => handlersRegistered;
