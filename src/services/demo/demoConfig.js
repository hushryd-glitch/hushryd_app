/**
 * Demo Configuration Service for HushRyd Mobile App
 * 
 * Manages demo mode state with AsyncStorage persistence.
 * Enables testing of passenger and driver flows without backend connection.
 * Requirements: 1.1, 1.4
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

// Storage keys for demo mode configuration
export const DEMO_STORAGE_KEYS = {
  DEMO_ENABLED: 'hushryd_demo_enabled',
  DEMO_ROLE: 'hushryd_demo_role',
  DEMO_USER_ID: 'hushryd_demo_user_id',
  DEMO_SHOW_INDICATOR: 'hushryd_demo_show_indicator',
};

// Valid demo roles
export const DEMO_ROLES = {
  PASSENGER: 'passenger',
  DRIVER: 'driver',
};

// Default demo user IDs
export const DEFAULT_USER_IDS = {
  passenger: 'demo-passenger-001',
  driver: 'demo-driver-001',
};

/**
 * Check if demo mode is enabled
 * @returns {Promise<boolean>} Whether demo mode is active
 */
export const isDemoMode = async () => {
  try {
    const enabled = await AsyncStorage.getItem(DEMO_STORAGE_KEYS.DEMO_ENABLED);
    return enabled === 'true';
  } catch (error) {
    console.error('Error checking demo mode:', error);
    return false;
  }
};

/**
 * Enable or disable demo mode
 * @param {boolean} enabled - Whether to enable demo mode
 * @returns {Promise<boolean>} Success status
 */
export const setDemoMode = async (enabled) => {
  try {
    await AsyncStorage.setItem(
      DEMO_STORAGE_KEYS.DEMO_ENABLED,
      enabled.toString()
    );
    
    // Set default role and indicator when enabling
    if (enabled) {
      const currentRole = await getDemoRole();
      if (!currentRole) {
        await setDemoRole(DEMO_ROLES.PASSENGER);
      }
      await setShowIndicator(true);
    }
    
    return true;
  } catch (error) {
    console.error('Error setting demo mode:', error);
    return false;
  }
};


/**
 * Get current demo user role
 * @returns {Promise<'passenger'|'driver'|null>} Current demo role
 */
export const getDemoRole = async () => {
  try {
    const role = await AsyncStorage.getItem(DEMO_STORAGE_KEYS.DEMO_ROLE);
    if (role === DEMO_ROLES.PASSENGER || role === DEMO_ROLES.DRIVER) {
      return role;
    }
    return null;
  } catch (error) {
    console.error('Error getting demo role:', error);
    return null;
  }
};

/**
 * Set demo user role
 * @param {'passenger'|'driver'} role - Role to set
 * @returns {Promise<boolean>} Success status
 */
export const setDemoRole = async (role) => {
  try {
    if (role !== DEMO_ROLES.PASSENGER && role !== DEMO_ROLES.DRIVER) {
      console.error('Invalid demo role:', role);
      return false;
    }
    
    await AsyncStorage.setItem(DEMO_STORAGE_KEYS.DEMO_ROLE, role);
    
    // Set corresponding user ID
    const userId = DEFAULT_USER_IDS[role];
    await AsyncStorage.setItem(DEMO_STORAGE_KEYS.DEMO_USER_ID, userId);
    
    return true;
  } catch (error) {
    console.error('Error setting demo role:', error);
    return false;
  }
};

/**
 * Get demo user ID
 * @returns {Promise<string|null>} Demo user ID
 */
export const getDemoUserId = async () => {
  try {
    return await AsyncStorage.getItem(DEMO_STORAGE_KEYS.DEMO_USER_ID);
  } catch (error) {
    console.error('Error getting demo user ID:', error);
    return null;
  }
};

/**
 * Check if demo mode indicator should be shown
 * @returns {Promise<boolean>} Whether to show indicator
 */
export const shouldShowIndicator = async () => {
  try {
    const show = await AsyncStorage.getItem(DEMO_STORAGE_KEYS.DEMO_SHOW_INDICATOR);
    return show !== 'false'; // Default to true
  } catch (error) {
    console.error('Error checking indicator setting:', error);
    return true;
  }
};

/**
 * Set whether to show demo mode indicator
 * @param {boolean} show - Whether to show indicator
 * @returns {Promise<boolean>} Success status
 */
export const setShowIndicator = async (show) => {
  try {
    await AsyncStorage.setItem(
      DEMO_STORAGE_KEYS.DEMO_SHOW_INDICATOR,
      show.toString()
    );
    return true;
  } catch (error) {
    console.error('Error setting indicator preference:', error);
    return false;
  }
};

/**
 * Get full demo configuration
 * @returns {Promise<Object>} Demo configuration object
 */
export const getConfig = async () => {
  try {
    const [enabled, role, userId, showIndicator] = await Promise.all([
      isDemoMode(),
      getDemoRole(),
      getDemoUserId(),
      shouldShowIndicator(),
    ]);
    
    return {
      enabled,
      userRole: role,
      userId,
      showIndicator,
    };
  } catch (error) {
    console.error('Error getting demo config:', error);
    return {
      enabled: false,
      userRole: null,
      userId: null,
      showIndicator: true,
    };
  }
};

/**
 * Reset demo mode configuration to defaults
 * @returns {Promise<boolean>} Success status
 */
export const resetDemoConfig = async () => {
  try {
    await Promise.all([
      AsyncStorage.removeItem(DEMO_STORAGE_KEYS.DEMO_ENABLED),
      AsyncStorage.removeItem(DEMO_STORAGE_KEYS.DEMO_ROLE),
      AsyncStorage.removeItem(DEMO_STORAGE_KEYS.DEMO_USER_ID),
      AsyncStorage.removeItem(DEMO_STORAGE_KEYS.DEMO_SHOW_INDICATOR),
    ]);
    return true;
  } catch (error) {
    console.error('Error resetting demo config:', error);
    return false;
  }
};

/**
 * Switch between passenger and driver roles without re-authentication
 * Maintains separate state for each role
 * Requirements: 5.1, 5.2, 5.3, 5.4
 * 
 * @param {Object} stateManager - Demo state manager instance for state isolation
 * @returns {Promise<Object>} Result with success status, new role, and user data
 */
export const switchRole = async (stateManager = null) => {
  try {
    // Check if demo mode is enabled
    const enabled = await isDemoMode();
    if (!enabled) {
      return {
        success: false,
        error: 'Demo mode is not enabled',
        role: null,
        user: null,
      };
    }
    
    // Get current role and determine new role
    const currentRole = await getDemoRole();
    const newRole = currentRole === DEMO_ROLES.PASSENGER 
      ? DEMO_ROLES.DRIVER 
      : DEMO_ROLES.PASSENGER;
    
    // Save current role's state before switching (if state manager provided)
    if (stateManager && typeof stateManager.saveRoleState === 'function') {
      stateManager.saveRoleState(currentRole);
    }
    
    // Set the new role
    const roleSet = await setDemoRole(newRole);
    if (!roleSet) {
      return {
        success: false,
        error: 'Failed to set new role',
        role: currentRole,
        user: null,
      };
    }
    
    // Restore new role's state (if state manager provided)
    if (stateManager && typeof stateManager.restoreRoleState === 'function') {
      stateManager.restoreRoleState(newRole);
    }
    
    // Get user data for the new role
    const userId = DEFAULT_USER_IDS[newRole];
    const userData = getRoleUserData(newRole, userId);
    
    return {
      success: true,
      role: newRole,
      previousRole: currentRole,
      user: userData,
    };
  } catch (error) {
    console.error('Error switching role:', error);
    return {
      success: false,
      error: error.message || 'Failed to switch role',
      role: null,
      user: null,
    };
  }
};

/**
 * Get user data for a specific role
 * Requirements: 5.1, 5.2
 * 
 * @param {'passenger'|'driver'} role - Role to get user data for
 * @param {string} userId - User ID
 * @returns {Object} User data object
 */
export const getRoleUserData = (role, userId = null) => {
  const id = userId || DEFAULT_USER_IDS[role];
  
  if (role === DEMO_ROLES.PASSENGER) {
    return {
      _id: id,
      name: 'Rahul Sharma',
      phone: '+919876543210',
      email: 'rahul.demo@hushryd.com',
      role: 'passenger',
      profilePhoto: null,
      emergencyContacts: [
        { name: 'Priya Sharma', phone: '+919876543211', relation: 'Spouse' }
      ],
      verified: true,
    };
  }
  
  if (role === DEMO_ROLES.DRIVER) {
    return {
      _id: id,
      name: 'Amit Kumar',
      phone: '+919876543220',
      email: 'amit.driver@hushryd.com',
      role: 'driver',
      profilePhoto: null,
      rating: 4.8,
      totalTrips: 156,
      verified: true,
      documents: {
        license: { status: 'verified' },
        registration: { status: 'verified' },
        insurance: { status: 'verified' },
        permit: { status: 'verified' },
      },
      vehicle: {
        type: 'sedan',
        make: 'Maruti Suzuki',
        model: 'Dzire',
        year: 2022,
        color: 'White',
        plateNumber: 'MH12AB1234',
        seats: 4,
      },
    };
  }
  
  return null;
};

/**
 * Get current role's user data
 * @returns {Promise<Object|null>} User data for current role
 */
export const getCurrentRoleUserData = async () => {
  try {
    const role = await getDemoRole();
    const userId = await getDemoUserId();
    
    if (!role) {
      return null;
    }
    
    return getRoleUserData(role, userId);
  } catch (error) {
    console.error('Error getting current role user data:', error);
    return null;
  }
};

export default {
  isDemoMode,
  setDemoMode,
  getDemoRole,
  setDemoRole,
  getDemoUserId,
  shouldShowIndicator,
  setShowIndicator,
  getConfig,
  resetDemoConfig,
  switchRole,
  getRoleUserData,
  getCurrentRoleUserData,
  DEMO_ROLES,
  DEMO_STORAGE_KEYS,
  DEFAULT_USER_IDS,
};
