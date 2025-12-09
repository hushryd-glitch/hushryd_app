/**
 * Tab Navigation Layout
 * 
 * Custom tab bar with orange highlight for active tab and white background.
 * Requirements: 3.1, 3.6, 4.1, 4.2
 */

import { Tabs } from 'expo-router';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TAB_CONFIG } from '../../src/config/tabConfig';
import { colors } from '../../src/theme';

/**
 * Custom Tab Bar Icon Component
 * @param {Object} props
 * @param {boolean} props.focused - Whether tab is active
 * @param {string} props.icon - Inactive icon name
 * @param {string} props.activeIcon - Active icon name
 */
const TabBarIcon = ({ focused, icon, activeIcon }) => {
  const iconName = focused ? activeIcon : icon;
  const iconColor = focused ? colors.primary : colors.textTertiary;
  
  return (
    <View style={styles.iconContainer}>
      <Ionicons name={iconName} size={24} color={iconColor} />
      {focused && <View style={styles.activeIndicator} />}
    </View>
  );
};

/**
 * Custom Tab Bar Label Component
 * @param {Object} props
 * @param {boolean} props.focused - Whether tab is active
 * @param {string} props.label - Tab label text
 */
const TabBarLabel = ({ focused, label }) => {
  return (
    <Text style={[
      styles.tabLabel,
      focused && styles.tabLabelActive
    ]}>
      {label}
    </Text>
  );
};

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: [
          styles.tabBar,
          { paddingBottom: Math.max(insets.bottom, 8) }
        ],
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textTertiary,
        tabBarHideOnKeyboard: true,
      }}
    >
      {TAB_CONFIG.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.label,
            tabBarIcon: ({ focused }) => (
              <TabBarIcon
                focused={focused}
                icon={tab.icon}
                activeIcon={tab.activeIcon}
              />
            ),
            tabBarLabel: ({ focused }) => (
              <TabBarLabel
                focused={focused}
                label={tab.label}
              />
            ),
          }}
        />
      ))}
      {/* Hide the search tab from tab bar since index is the main search */}
      <Tabs.Screen
        name="search"
        options={{
          href: null,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    height: Platform.OS === 'ios' ? 88 : 64,
    paddingTop: 8,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  iconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  activeIndicator: {
    position: 'absolute',
    bottom: -4,
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.primary,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.textTertiary,
    marginTop: 2,
  },
  tabLabelActive: {
    color: colors.primary,
    fontWeight: '600',
  },
});
