/**
 * HushRyd Responsive Container Component
 * 
 * A container component that constrains content width on large screens
 * and centers content horizontally for screens wider than 428px.
 * 
 * Requirements: 5.2
 */

import React from 'react';
import { View, StyleSheet, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../../theme';

// Maximum content width for large screens
const MAX_CONTENT_WIDTH = 428;
const LARGE_SCREEN_WIDTH = 428;

/**
 * @typedef {Object} ContainerProps
 * @property {React.ReactNode} children - Child components
 * @property {boolean} [safe=false] - Whether to use SafeAreaView
 * @property {boolean} [padded=true] - Whether to apply horizontal padding
 * @property {Object} [style] - Additional styles
 * @property {string} [backgroundColor] - Background color override
 */

/**
 * Responsive Container Component
 * 
 * @param {ContainerProps} props
 */
const Container = ({
  children,
  safe = false,
  padded = true,
  style,
  backgroundColor = colors.background,
  ...props
}) => {
  const { width } = useWindowDimensions();
  
  // Calculate if we need to constrain width
  const isLargeScreen = width > LARGE_SCREEN_WIDTH;
  const contentWidth = isLargeScreen ? MAX_CONTENT_WIDTH : width;
  const horizontalPadding = isLargeScreen ? (width - MAX_CONTENT_WIDTH) / 2 : 0;
  
  const containerStyle = [
    styles.container,
    { backgroundColor },
    isLargeScreen && styles.largeScreenContainer,
    style,
  ];
  
  const contentStyle = [
    styles.content,
    padded && styles.padded,
    isLargeScreen && {
      maxWidth: MAX_CONTENT_WIDTH,
      alignSelf: 'center',
      width: '100%',
    },
  ];
  
  const Wrapper = safe ? SafeAreaView : View;
  
  return (
    <Wrapper style={containerStyle} {...props}>
      <View style={contentStyle}>
        {children}
      </View>
    </Wrapper>
  );
};

/**
 * ScrollContainer - A scrollable version of Container
 * Useful for screens with content that may exceed viewport height
 */
const ScrollContainer = ({
  children,
  safe = false,
  padded = true,
  style,
  contentContainerStyle,
  backgroundColor = colors.background,
  ...props
}) => {
  const { width } = useWindowDimensions();
  const ScrollView = require('react-native').ScrollView;
  
  const isLargeScreen = width > LARGE_SCREEN_WIDTH;
  
  const containerStyle = [
    styles.container,
    { backgroundColor },
    style,
  ];
  
  const scrollContentStyle = [
    styles.scrollContent,
    padded && styles.padded,
    isLargeScreen && {
      maxWidth: MAX_CONTENT_WIDTH,
      alignSelf: 'center',
      width: '100%',
    },
    contentContainerStyle,
  ];
  
  const Wrapper = safe ? SafeAreaView : View;
  
  return (
    <Wrapper style={containerStyle}>
      <ScrollView
        contentContainerStyle={scrollContentStyle}
        showsVerticalScrollIndicator={false}
        {...props}
      >
        {children}
      </ScrollView>
    </Wrapper>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  largeScreenContainer: {
    alignItems: 'center',
  },
  content: {
    flex: 1,
    width: '100%',
  },
  scrollContent: {
    flexGrow: 1,
  },
  padded: {
    paddingHorizontal: 16,
  },
});

// Export constants for testing
Container.MAX_CONTENT_WIDTH = MAX_CONTENT_WIDTH;
Container.LARGE_SCREEN_WIDTH = LARGE_SCREEN_WIDTH;

export default Container;
export { ScrollContainer, MAX_CONTENT_WIDTH, LARGE_SCREEN_WIDTH };
