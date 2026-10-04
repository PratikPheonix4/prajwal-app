import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Circle, Ellipse, Defs, RadialGradient, Stop } from 'react-native-svg';
import AsyncStorage from '@react-native-async-storage/async-storage';

const FlameIcon = () => (
  <Svg width="120" height="160" viewBox="0 0 120 160">
    <Defs>
      <RadialGradient id="glowGrad" cx="50%" cy="80%" r="50%">
        <Stop offset="0%" stopColor="#FFB800" stopOpacity="0.3"/>
        <Stop offset="100%" stopColor="#FFB800" stopOpacity="0"/>
      </RadialGradient>
    </Defs>

    {/* Glow base */}
    <Ellipse cx="60" cy="140" rx="45" ry="14"
      fill="url(#glowGrad)"/>

    {/* Outer flame — dark gold */}
    <Path
      d="M60 5
         C60 5 35 35 30 65
         C25 90 30 110 35 125
         C40 138 52 148 60 148
         C68 148 80 138 85 125
         C90 110 95 90 90 65
         C85 35 60 5 60 5Z"
      fill="#CC8800"
    />

    {/* Middle flame — bright gold */}
    <Path
      d="M60 20
         C60 20 40 48 37 73
         C34 95 38 114 43 127
         C48 139 55 146 60 146
         C65 146 72 139 77 127
         C82 114 86 95 83 73
         C80 48 60 20 60 20Z"
      fill="#FFB800"
    />

    {/* Left blue wing */}
    <Path
      d="M60 55
         C60 55 45 65 38 82
         C33 95 36 112 42 124
         C46 115 48 100 50 88
         C52 76 55 65 60 55Z"
      fill="#4A9EFF"
      opacity="0.75"
    />

    {/* Right blue wing */}
    <Path
      d="M60 55
         C60 55 75 65 82 82
         C87 95 84 112 78 124
         C74 115 72 100 70 88
         C68 76 65 65 60 55Z"
      fill="#4A9EFF"
      opacity="0.55"
    />

    {/* Inner bright flame — light gold */}
    <Path
      d="M60 40
         C60 40 47 62 45 82
         C43 100 47 118 52 130
         C55 138 58 143 60 144
         C62 143 65 138 68 130
         C73 118 77 100 75 82
         C73 62 60 40 60 40Z"
      fill="#FFE566"
    />

    {/* Inner core — white hot */}
    <Path
      d="M60 70
         C60 70 52 85 51 100
         C50 112 54 126 58 134
         C59 138 60 138 60 138
         C60 138 61 136 62 134
         C66 126 70 112 69 100
         C68 85 60 70 60 70Z"
      fill="#FFFDE7"
      opacity="0.95"
    />

    {/* Flame heart — pure white dot */}
    <Circle cx="60" cy="128" r="5" fill="#FFFFFF" opacity="0.9"/>
    <Circle cx="60" cy="128" r="2.5" fill="#FFE566"/>

    {/* Sparkle left */}
    <Circle cx="32" cy="75" r="2" fill="#FFB800" opacity="0.7"/>
    <Circle cx="25" cy="95" r="1.5" fill="#4A9EFF" opacity="0.6"/>

    {/* Sparkle right */}
    <Circle cx="88" cy="75" r="2" fill="#FFB800" opacity="0.7"/>
    <Circle cx="95" cy="95" r="1.5" fill="#4A9EFF" opacity="0.6"/>

    {/* Top sparkle */}
    <Circle cx="60" cy="8" r="1.5" fill="#FFE566" opacity="0.8"/>
    <Circle cx="48" cy="15" r="1" fill="#FFB800" opacity="0.6"/>
    <Circle cx="72" cy="15" r="1" fill="#FFB800" opacity="0.6"/>
  </Svg>
);

export default function SplashScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // DEV ONLY - uncomment to reset onboarding
    // await AsyncStorage.removeItem('hasSeenOnboarding');

    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start();

    // Pulse animation for flame
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.03,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.97,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    );
    pulse.start();

    const timeout = setTimeout(async () => {
      try {
        const hasSeenOnboarding = await AsyncStorage.getItem('hasSeenOnboarding');
        if (hasSeenOnboarding !== null) {
          // User has seen onboarding, go to MainTabs
          if (navigation) navigation.replace('MainTabs');
        } else {
          // First time, show onboarding
          if (navigation) navigation.replace('Onboarding');
        }
      } catch (error) {
        console.error('Failed to load onboarding state', error);
        // Default to showing onboarding on error
        if (navigation) navigation.replace('Onboarding');
      }
    }, 3000);

    return () => {
      clearTimeout(timeout);
      pulse.stop();
    };
  }, []);

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      {/* Gold top bar */}
      <View style={styles.topBar} />

      <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
        {/* Flame with pulse animation */}
        <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
          <FlameIcon />
        </Animated.View>

        {/* Gold divider lines */}
        <View style={styles.dividerContainer}>
          <View style={styles.dividerLine} />
          <View style={styles.dividerLine} />
        </View>

        {/* PRAJWAL wordmark */}
        <Text style={styles.title}>PRAJWAL</Text>

        {/* Tagline */}
        <Text style={styles.tagline}>India's payment, brilliantly simple.</Text>

        {/* Fullform */}
        <Text style={styles.fullform}>Access rupees without any limits</Text>
      </Animated.View>

      {/* Gold bottom bar */}
      <View style={styles.bottomBar} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0F2C',
    justifyContent: 'center',
    alignItems: 'center',
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 5,
    backgroundColor: '#FFB800',
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 5,
    backgroundColor: '#FFB800',
  },
  content: {
    alignItems: 'center',
    gap: 16,
  },
  dividerContainer: {
    flexDirection: 'row',
    gap: 24,
    alignItems: 'center',
  },
  dividerLine: {
    width: 40,
    height: 1,
    backgroundColor: '#FFB800',
    opacity: 0.6,
  },
  title: {
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    color: '#FFFFFF',
    fontSize: 52,
    fontWeight: '400',
    letterSpacing: 10,
  },
  tagline: {
    color: '#8892A4',
    fontSize: 12,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  fullform: {
    color: '#4A9EFF',
    fontSize: 10,
    letterSpacing: 1,
  },
});