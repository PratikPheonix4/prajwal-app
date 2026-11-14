import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated } from 'react-native';

export default function AnimatedScanButton({ focused }) {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Pulse animation - continuous
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.15,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    );

    // Glow animation - continuous
    const glow = Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(glowAnim, {
          toValue: 0,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    );

    pulse.start();
    glow.start();

    return () => {
      pulse.stop();
      glow.stop();
    };
  }, []);

  return (
    <TouchableOpacity
      style={styles.wrapper}
      activeOpacity={0.8}
    >
      <View style={styles.wrapper}>
        {/* Outer glow ring */}
        <Animated.View
          style={[
            styles.glowRing,
            {
              opacity: glowAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [0.2, 0.6],
              }),
              transform: [{ scale: pulseAnim }],
            },
          ]}
        />

        {/* Main button circle */}
        <Animated.View
          style={[
            styles.circle,
            {
              backgroundColor: focused ? '#FFB800' : '#1A2235',
              borderColor: '#FFB800',
              transform: [{ scale: pulseAnim }],
            },
          ]}
        >
          {/* QR Icon - 4 squares */}
          <View style={styles.qrIcon}>
            <View style={styles.qrRow}>
              <View style={[styles.qrSquare,
                { backgroundColor: focused ? '#0A0F2C' : '#FFB800' }]} />
              <View style={[styles.qrSquare,
                { backgroundColor: focused ? '#0A0F2C' : '#FFB800' }]} />
            </View>
            <View style={styles.qrRow}>
              <View style={[styles.qrSquare,
                { backgroundColor: focused ? '#0A0F2C' : '#FFB800' }]} />
              <View style={[styles.qrSquare,
                { backgroundColor: focused ? '#0A0F2C' : '#FFB800' }]} />
            </View>
          </View>
        </Animated.View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 64,
    height: 64,
    marginBottom: 20,
  },
  glowRing: {
    position: 'absolute',
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#FFB800',
  },
  circle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#FFB800',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 10,
    elevation: 8,
  },
  qrIcon: {
    gap: 3,
  },
  qrRow: {
    flexDirection: 'row',
    gap: 3,
  },
  qrSquare: {
    width: 8,
    height: 8,
    borderRadius: 1,
  },
});

