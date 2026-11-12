import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { PrajwalLogo } from '../components/Icons';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const statusMessages = [
  'Connecting to UPI network...',
  'Verifying merchant...',
  'Processing payment...',
  'Almost there...',
];

export default function ProcessingScreen({ route, navigation }) {
  const insets = useSafeAreaInsets();
  const { merchant, amount, foreignAmount, currency, currencySymbol } = route.params;
  const [currentStatus, setCurrentStatus] = useState(0);
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const rippleAnim = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Pulse animation for logo (0.95 → 1.05 → 0.95)
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.05,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.95,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    );
    pulse.start();

    // Ripple animation
    const ripple = Animated.loop(
      Animated.sequence([
        Animated.timing(rippleAnim, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(rippleAnim, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ])
    );
    ripple.start();

    // Circular progress ring animation (fills over 2.5s)
    const progressAnimation = Animated.timing(progressAnim, {
      toValue: 1,
      duration: 2500,
      useNativeDriver: false,
    }).start();

    // Cycle through status messages
    const statusInterval = setInterval(() => {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start(() => {
        setCurrentStatus((prev) => (prev + 1) % statusMessages.length);
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }).start();
      });
    }, 800);

    // Navigate to success after 2.5 seconds
    const successTimeout = setTimeout(() => {
      navigation.replace('Success', {
        merchant,
        amount,
        foreignAmount,
        currency,
        currencySymbol: currencySymbol || '$',
        transactionId: `PRAJWAL-${Math.floor(Math.random() * 10000000)}`,
      });
    }, 2500);

    return () => {
      clearInterval(statusInterval);
                  clearTimeout(successTimeout);
                  pulse.stop();
                  ripple.stop();
                  progressAnimation.stop();
                };
  }, []);

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      {/* Ripple effect */}
      <Animated.View
        style={[
          styles.ripple,
          {
            transform: [
              {
                scale: rippleAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [1, 2],
                }),
              },
            ],
            opacity: rippleAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [0.5, 0],
            }),
          },
        ]}
      />

      {/* Logo */}
      <Animated.View style={[styles.logoContainer, { transform: [{ scale: pulseAnim }] }]}>
        <PrajwalLogo size={80} />
      </Animated.View>

      {/* PRAJWAL text with pulse */}
      <Animated.Text
        style={[
          styles.prajwalText,
          {
            transform: [{ scale: pulseAnim }],
          },
        ]}
      >
        PRAJWAL
      </Animated.Text>

      {/* Circular progress ring */}
      <View style={styles.progressRingContainer}>
        <Svg width={120} height={120} style={styles.progressRing}>
          {/* Background circle */}
          <Circle
            cx={60}
            cy={60}
            r={54}
            stroke="#1A2235"
            strokeWidth={6}
            fill="transparent"
          />
          {/* Progress circle */}
          <AnimatedCircle
            cx={60}
            cy={60}
            r={54}
            stroke="#FFB800"
            strokeWidth={6}
            fill="transparent"
            strokeDasharray={339.292}
            strokeDashoffset={progressAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [339.292, 0],
            })}
            strokeLinecap="round"
            rotation={-90}
            origin={{ x: 60, y: 60 }}
          />
        </Svg>
      </View>

      {/* Status text */}
      <Animated.View style={{ opacity: fadeAnim }}>
        <Text style={styles.statusText}>{statusMessages[currentStatus]}</Text>
      </Animated.View>

      {/* Payment info */}
      <View style={styles.paymentInfo}>
        <Text style={styles.paymentAmount}>₹{Number(amount ?? 0).toFixed(2)}</Text>
        <Text style={styles.paymentMerchant}>to {merchant.name}</Text>
      </View>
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
  ripple: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#FFB800',
  },
  logoContainer: {
    marginBottom: 16,
  },
  prajwalText: {
    color: '#FFB800',
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: 4,
    marginBottom: 32,
  },
  progressRingContainer: {
    marginBottom: 32,
  },
  progressRing: {
    transform: [{ rotate: '-90deg' }],
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 48,
  },
  paymentInfo: {
    alignItems: 'center',
  },
  paymentAmount: {
    color: '#FFB800',
    fontSize: 32,
    fontWeight: '700',
    marginBottom: 8,
  },
  paymentMerchant: {
    color: '#8892A4',
    fontSize: 16,
  },
});
