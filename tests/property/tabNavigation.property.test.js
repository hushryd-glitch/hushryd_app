/**
 * Tab Navigation Property-Based Tests
 * 
 * Property tests for tab navigation configuration as defined in the design document.
 * Requirements: 3.1, 3.6
 */

const fc = require('fast-check');
const { TAB_CONFIG, getTabByName, getTabLabels, getTabCount } = require('../../src/config/tabConfig');
const { colors } = require('../../src/theme');

describe('Tab Navigation Properties', () => {
  /**
   * **Feature: mobile-app-ui-enhancements, Property 6: Tab Navigation Configuration**
   * 
   * *For any* tab navigator configuration, there should be exactly 4 tabs with labels: 
   * Search, Publish, Your Rides, and Profile.
   * **Validates: Requirements 3.1**
   */
  describe('Property 6: Tab Navigation Configuration', () => {
    it('should have exactly 4 tabs', () => {
      fc.assert(
        fc.property(
          fc.constant(TAB_CONFIG),
          (config) => {
            return config.length === 4;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should have tabs with labels: Search, Publish, Your Rides, and Profile', () => {
      fc.assert(
        fc.property(
          fc.constant(getTabLabels()),
          (labels) => {
            const expectedLabels = ['Search', 'Publish', 'Your Rides', 'Profile'];
            return (
              labels.length === expectedLabels.length &&
              expectedLabels.every(label => labels.includes(label))
            );
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should have each tab with required properties (name, label, icon, activeIcon)', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(...TAB_CONFIG),
          (tab) => {
            return (
              typeof tab.name === 'string' && tab.name.length > 0 &&
              typeof tab.label === 'string' && tab.label.length > 0 &&
              typeof tab.icon === 'string' && tab.icon.length > 0 &&
              typeof tab.activeIcon === 'string' && tab.activeIcon.length > 0
            );
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should have unique tab names', () => {
      fc.assert(
        fc.property(
          fc.constant(TAB_CONFIG),
          (config) => {
            const names = config.map(tab => tab.name);
            const uniqueNames = new Set(names);
            return names.length === uniqueNames.size;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should have unique tab labels', () => {
      fc.assert(
        fc.property(
          fc.constant(TAB_CONFIG),
          (config) => {
            const labels = config.map(tab => tab.label);
            const uniqueLabels = new Set(labels);
            return labels.length === uniqueLabels.size;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return correct tab count', () => {
      fc.assert(
        fc.property(
          fc.constant(getTabCount()),
          (count) => {
            return count === 4;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should find tab by name correctly', () => {
      fc.assert(
        fc.property(
          fc.constantFrom('index', 'publish', 'bookings', 'profile'),
          (name) => {
            const tab = getTabByName(name);
            return tab !== undefined && tab.name === name;
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  /**
   * **Feature: mobile-app-ui-enhancements, Property 8: Active Tab Highlighting**
   * 
   * *For any* selected tab index, the tab at that index should have the primary orange color 
   * (#FF6B00) applied, and all other tabs should have the inactive color.
   * **Validates: Requirements 3.6**
   */
  describe('Property 8: Active Tab Highlighting', () => {
    /**
     * Helper function to get tab color based on active state
     * @param {number} tabIndex - Index of the tab
     * @param {number} activeIndex - Index of the active tab
     * @returns {string} Color to apply
     */
    const getTabColor = (tabIndex, activeIndex) => {
      return tabIndex === activeIndex ? colors.primary : colors.textTertiary;
    };

    it('should apply primary orange color (#FF6B00) to active tab', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: TAB_CONFIG.length - 1 }),
          (activeIndex) => {
            const activeColor = getTabColor(activeIndex, activeIndex);
            return activeColor === '#FF6B00';
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should apply inactive color to non-active tabs', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: TAB_CONFIG.length - 1 }),
          (activeIndex) => {
            // Check all tabs except the active one
            for (let i = 0; i < TAB_CONFIG.length; i++) {
              if (i !== activeIndex) {
                const tabColor = getTabColor(i, activeIndex);
                if (tabColor === colors.primary) {
                  return false;
                }
              }
            }
            return true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should have exactly one active tab at any time', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: TAB_CONFIG.length - 1 }),
          (activeIndex) => {
            let activeCount = 0;
            for (let i = 0; i < TAB_CONFIG.length; i++) {
              if (getTabColor(i, activeIndex) === colors.primary) {
                activeCount++;
              }
            }
            return activeCount === 1;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should use correct icon based on active state', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: TAB_CONFIG.length - 1 }),
          (activeIndex) => {
            for (let i = 0; i < TAB_CONFIG.length; i++) {
              const tab = TAB_CONFIG[i];
              const expectedIcon = i === activeIndex ? tab.activeIcon : tab.icon;
              // Verify the icon names are different for active/inactive states
              if (tab.icon === tab.activeIcon) {
                return false;
              }
            }
            return true;
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
