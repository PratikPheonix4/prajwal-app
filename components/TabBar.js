import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HomeIcon, HistoryIcon, ProfileIcon, ScanIcon } from './Icons';

function TabItem({ route, state, descriptors, navigation, insets }) {
  const { options } = descriptors[route.key];
  const label = options.tabBarLabel !== undefined ? options.tabBarLabel : route.name;
  const isFocused = state.index === state.routes.indexOf(route);

  const onPress = () => {
    const event = navigation.emit({
      type: 'tabPress',
      target: route.key,
      canPreventDefault: true,
    });

    if (!event.defaultPrevented) {
      navigation.navigate(route.name);
    }
  };

  const color = isFocused ? '#FFB800' : '#8A97B5';

  // Get icon for each tab (plain, static — no animations)
  const renderIcon = () => {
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
      activeOpacity={0.8}
    >
      <View style={styles.tabContent}>
        {renderIcon()}
        <Text style={[styles.tabLabel, isFocused && styles.tabLabelFocused]}>
          {label}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

export default function TabBar({ state, descriptors, navigation, tabBarStyle }) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, tabBarStyle, { paddingBottom: insets.bottom + 8 }]}>
      {state.routes.map((route) => (
        <TabItem
          key={route.key}
          route={route}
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
    justifyContent: 'center',
    paddingBottom: 4,
  },
  tabContent: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  tabLabel: {
    color: '#8A97B5',
    fontSize: 12,
    fontWeight: '600',
  },
  tabLabelFocused: {
    color: '#FFB800',
  },
});
