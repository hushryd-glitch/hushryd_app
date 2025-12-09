/**
 * Tab Navigation Configuration
 * 
 * Defines the tab configuration for the bottom navigation bar.
 * Requirements: 3.1
 */

/**
 * @typedef {Object} TabConfig
 * @property {string} name - Tab route name
 * @property {string} label - Display label
 * @property {string} icon - Icon name (inactive state)
 * @property {string} activeIcon - Active state icon name
 */

/**
 * Tab configuration for bottom navigation
 * Includes Search, Publish, Your Rides, and Profile tabs
 * @type {TabConfig[]}
 */
const TAB_CONFIG = [
  { 
    name: 'index', 
    label: 'Search', 
    icon: 'search-outline', 
    activeIcon: 'search' 
  },
  { 
    name: 'publish', 
    label: 'Publish', 
    icon: 'add-circle-outline', 
    activeIcon: 'add-circle' 
  },
  { 
    name: 'bookings', 
    label: 'Your Rides', 
    icon: 'car-outline', 
    activeIcon: 'car' 
  },
  { 
    name: 'profile', 
    label: 'Profile', 
    icon: 'person-outline', 
    activeIcon: 'person' 
  },
];

/**
 * Get tab configuration by name
 * @param {string} name - Tab route name
 * @returns {TabConfig|undefined} Tab configuration or undefined
 */
const getTabByName = (name) => {
  return TAB_CONFIG.find(tab => tab.name === name);
};

/**
 * Get all tab labels
 * @returns {string[]} Array of tab labels
 */
const getTabLabels = () => {
  return TAB_CONFIG.map(tab => tab.label);
};

/**
 * Get tab count
 * @returns {number} Number of tabs
 */
const getTabCount = () => {
  return TAB_CONFIG.length;
};

module.exports = {
  TAB_CONFIG,
  getTabByName,
  getTabLabels,
  getTabCount,
};
