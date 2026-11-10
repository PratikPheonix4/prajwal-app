import React, { useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Easing } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HomeIcon, HistoryIcon, ProfileIcon, ScanIcon } from './Icons';

// Individual tab item with its own animated value for native driver animations
function TabItem({ route, index, state, descriptors, navigation, insets }) {
  const { options } = descriptors[route.key];
  const label = options.tabBarLabel !== undefined ? options.tabBarLabel : route.name;
  const isFocused = state.index === index;

  // Create animated value once per tab using useRef
  const anim = useRef(new Animated.Value(isFocused ? 1 : 0)).current;

  // Animate when focus changes
  useEffect(() => {
    Animated.timing(anim, {
      toValue: isFocused ? 1 : 0,
      duration: 200,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [isFocused, anim]);

  const onPress = () => {
    const event = navigation.emit({
      type: 'tabPress',
      target: route.key,
      canPreventDefault: true,
    });

    if (!isFocused && !event.defaultPrevented) {
      navigation.navigate(route.name);
    }
  };

  // Scale and opacity for the highlight bar (native driver compatible)
  const highlightScale = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });
  const highlightOpacity = anim;

  // Opacity for the background pill
  const pillOpacity = anim;

  // Special handling for Scan tab with custom icon
  if (route.name === 'Scanner' && options.tabBarIcon) {
    return (
      <TouchableOpacity
        key={route.key}
        onPress={onPress}
        style={styles.tab}
        activeOpacity={0.7}
      >
        <View style={styles.tabContent}>
          {options.tabBarIcon({ focused: isFocused })}
          <Animated.View
            style={[
              styles.highlightBar,
              {
                opacity: highlightOpacity,
                transform: [{ scaleX: highlightScale }],
              },
            ]}
          />
        </View>
      </TouchableOpacity>
    );
  }

  // Get icon for each tab
  const renderIcon = () => {
    const color = isFocused ? '#FFB800' : '#8892A4';
    switch (route.name) {
      case 'Home':
        return <HomeIcon size={24} color={color} />;
      case 'History':
        return <HistoryIcon size={24} color={color} />;
      case 'Profile':
        return <ProfileIcon size={24} color={color} />;
      case 'Scanner':
        return <ScanIcon size={24} color={color} />;
      default:
        return null;
    }
  };

  return (
    <TouchableOpacity
      key={route.key}
      onPress={onPress}
      style={styles.tab}
      activeOpacity={0.7}
    >
      <View style={styles.tabContent}>
        {/* Background pill for active tab */}
        <Animated.View
          style={[
            styles.activePill,
            {
              opacity: pillOpacity,
            },
          ]}
        >
          {renderIcon()}
          <Text style={[styles.tabLabel, isFocused && styles.tabLabelFocused]}>
            {label}
          </Text>
        </Animated.View>

        {/* Render icon and label outside pill for inactive tabs */}
        {!isFocused && (
          <>
            {renderIcon()}
            <Text style={[styles.tabLabel, isFocused && styles.tabLabelFocused]}>
              {label}
            </Text>
          </>
        )}

        {/* Highlight bar at bottom */}
        <Animated.View
          style={[
            styles.highlightBar,
            {
              opacity: highlightOpacity,
              transform: [{ scaleX: highlightScale }],
            },
          ]}
        />
      </View>
    </TouchableOpacity>
  );
}

export default function TabBar({ state, descriptors, navigation, tabBarStyle }) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, tabBarStyle, { paddingBottom: insets.bottom + 8 }]}>
      {state.routes.map((route, index) => (
        <TabItem
          key={route.key}
          route={route}
          index={index}
          state={state}
          descriptors={descriptors}
          navigation={navigation}
          insets={insets}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: '#0A0F2C',
    paddingTop: 12,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end', // Align to bottom for highlight bar positioning
    paddingBottom: 4,
  },
  tabContent: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  tabLabel: {
    color: '#8892A4',
    fontSize: 12,
    fontWeight: '600',
  },
  tabLabelFocused: {
    color: '#FFB800',
  },
  // Gold highlight bar: 24x3, rounded, centered at bottom
  highlightBar: {
    position: 'absolute',
    bottom: 0,
    width: 24,
    height: 3,
    borderRadius: 2,
    backgroundColor: '#FFB800',
    // Soft gold glow
    shadowColor: '#FFB800',
    shadowOpacity: 0.8,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 0 },
    elevation: 4,
    transformOrigin: 'center',
  },
  // Optional: subtle rounded background pill behind active icon+label
  activePill: {
    backgroundColor: 'rgba(255,184,0,0.10)',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 6,
    gap: 4,
  },
});