/**
 * Demo Mode Indicator Component
 * 
 * Displays a floating badge when demo mode is active.
 * Shows current role and provides quick access to role switching.
 * Requirements: 1.2
 */

import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  Animated,
  Dimensions,
} from 'react-native';
import { isDemoMode, getDemoRole, switchRole } from '../../services/demo/demoConfig';
import demoStateManager from '../../services/demo/demoStateManager';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

/**
 * Demo mode indicator badge component
 * @param {Object} props
 * @param {Object} props.style - Additional styles for the container
 * @param {Function} props.onRoleSwitch - Callback when role is switched
 * @returns {JSX.Element|null}
 */
export const DemoModeIndicator = ({ style, onRoleSwitch }) => {
  const [visible, setVisible] = useState(false);
  const [role, setRole] = useState(null);
  const [expanded, setExpanded] = useState(false);
  const [switching, setSwitching] = useState(false);
  
  // Animation values
  const slideAnim = useState(new Animated.Value(-100))[0];
  const expandAnim = useState(new Animated.Value(0))[0];

  // Check demo mode status on mount and periodically
  useEffect(() => {
    const checkDemoMode = async () => {
      const enabled = await isDemoMode();
      const currentRole = await getDemoRole();
      setVisible(enabled);
      setRole(currentRole);
    };

    checkDemoMode();
    
    // Check periodically in case demo mode changes
    const interval = setInterval(checkDemoMode, 2000);
    return () => clearInterval(interval);
  }, []);

  // Animate in/out based on visibility
  useEffect(() => {
    Animated.spring(slideAnim, {
      toValue: visible ? 0 : -100,
      friction: 8,
      tension: 40,
      useNativeDriver: true,
    }).start();
  }, [visible, slideAnim]);

  // Animate expansion
  useEffect(() => {
    Animated.timing(expandAnim, {
      toValue: expanded ? 1 : 0,
      duration: 200,
      useNativeDriver: false,
    }).start();
  }, [expanded, expandAnim]);

  const handlePress = () => {
    setExpanded(!expanded);
  };

  const handleRoleSwitch = async () => {
    if (switching) return;
    
    setSwitching(true);
    try {
      const result = await switchRole(demoStateManager);
      if (result.success) {
        setRole(result.role);
        setExpanded(false);
        if (onRoleSwitch) {
          onRoleSwitch(result.role, result.user);
        }
      }
    } catch (error) {
      console.error('Error switching role:', error);
    } finally {
      setSwitching(false);
    }
  };

  if (!visible) {
    return null;
  }

  const roleLabel = role === 'driver' ? '🚗 Driver' : '👤 Passenger';
  const switchToLabel = role === 'driver' ? 'Switch to Passenger' : 'Switch to Driver';

  const expandedHeight = expandAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 44],
  });

  return (
    <Animated.View 
      style={[
        styles.container, 
        style,
        { transform: [{ translateY: slideAnim }] }
      ]}
    >
      <TouchableOpacity 
        style={styles.badge}
        onPress={handlePress}
        activeOpacity={0.8}
        accessibilityLabel="Demo mode indicator"
        accessibilityRole="button"
        accessibilityHint="Tap to expand demo mode options"
      >
        <View style={styles.indicator} />
        <Text style={styles.badgeText}>DEMO</Text>
        <Text style={styles.roleText}>{roleLabel}</Text>
        <Text style={styles.chevron}>{expanded ? '▲' : '▼'}</Text>
      </TouchableOpacity>

      <Animated.View style={[styles.expandedContent, { height: expandedHeight }]}>
        <TouchableOpacity
          style={styles.switchButton}
          onPress={handleRoleSwitch}
          disabled={switching}
          accessibilityLabel={switchToLabel}
          accessibilityRole="button"
        >
          <Text style={styles.switchButtonText}>
            {switching ? 'Switching...' : switchToLabel}
          </Text>
        </TouchableOpacity>
      </Animated.View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 50,
    alignSelf: 'center',
    zIndex: 9999,
    elevation: 10,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#7c3aed',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  indicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#22c55e',
    marginRight: 8,
  },
  badgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    marginRight: 8,
  },
  roleText: {
    color: '#e9d5ff',
    fontSize: 12,
    fontWeight: '500',
    marginRight: 4,
  },
  chevron: {
    color: '#e9d5ff',
    fontSize: 10,
  },
  expandedContent: {
    overflow: 'hidden',
    backgroundColor: '#7c3aed',
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
    marginTop: -8,
    paddingTop: 8,
  },
  switchButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    marginHorizontal: 8,
    marginBottom: 8,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  switchButtonText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
});

export default DemoModeIndicator;
