import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { HomeIcon, HistoryIcon, ProfileIcon } from './Icons';

export default function TabBar({ state, descriptors, navigation, tabBarStyle }) {
  return (
    <View style={[styles.container, tabBarStyle]}>
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const label = options.tabBarLabel !== undefined ? options.tabBarLabel : route.name;
        const isFocused = state.index === index;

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

        // Special handling for Scan tab with custom icon
        if (route.name === 'Scanner' && options.tabBarIcon) {
          return (
            <TouchableOpacity
              key={route.key}
              onPress={onPress}
              style={styles.tab}
              activeOpacity={0.7}
            >
              {options.tabBarIcon({ focused: isFocused })}
            </TouchableOpacity>
          );
        }

        return (
          <TouchableOpacity
            key={route.key}
            onPress={onPress}
            style={styles.tab}
            activeOpacity={0.7}
          >
            {route.name === 'Home' && (
              <HomeIcon size={24} color={isFocused ? '#FFB800' : '#8892A4'} />
            )}
            {route.name === 'History' && (
              <HistoryIcon size={24} color={isFocused ? '#FFB800' : '#8892A4'} />
            )}
            {route.name === 'Profile' && (
              <ProfileIcon size={24} color={isFocused ? '#FFB800' : '#8892A4'} />
            )}
            <Text style={[styles.tabLabel, isFocused && styles.tabLabelFocused]}>
              {label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: '#0A0F2C',
    paddingBottom: 8,
    paddingTop: 12,
  },
  tab: {
    flex: 1,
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
});
