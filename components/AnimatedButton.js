import React, { useRef } from 'react';
import { TouchableOpacity, Animated, View, Text, StyleSheet } from 'react-native';

export const AnimatedButton = ({ title, onPress, variant = 'filled', style, textStyle, icon }) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.96,
      useNativeDriver: true,
      friction: 8,
      tension: 40,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      friction: 8,
      tension: 40,
    }).start();
  };

  return (
    <Animated.View style={[{ transform: [{ scale: scaleAnim }] }, style]}>
      <TouchableOpacity
        style={[
          styles.button,
          variant === 'outline' && styles.outlineButton,
        ]}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={1}
      >
        {icon && <View style={styles.iconContainer}>{icon}</View>}
        <Text style={[styles.buttonText, variant === 'outline' && styles.outlineText, textStyle]}>
          {title}
        </Text>
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  button: {
    backgroundColor: '#FFB800',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  outlineButton: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: '#FFB800',
  },
  buttonText: {
    color: '#0A0F2C',
    fontSize: 16,
    fontWeight: '700',
  },
  outlineText: {
    color: '#FFB800',
  },
  iconContainer: {
    marginRight: 8,
  },
});

