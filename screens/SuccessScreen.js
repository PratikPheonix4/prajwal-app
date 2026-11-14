import React, { useEffect, useRef, useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Animated, Dimensions
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Sharing from 'expo-sharing';
import Share from 'react-native-share';
import { captureRef } from 'react-native-view-shot';
import { ShareIcon, BackIcon } from '../components/Icons';
import { Button } from '../components/UI';
import * as Haptics from 'expo-haptics';
import { useApp } from '../context/AppContext';

const { width, height } = Dimensions.get('window');

const CONFETTI_COLORS = ['#FFB800', '#4A9EFF', '#FFFFFF', '#FF6B6B', '#69DB7C', '#FFE566'];


const useConfettiParticles = (count = 20) => {
  const particles = useMemo(() => {
    const result = [];
    for (let index = 0; index < count; index++) {
      const translateX = new Animated.Value(0);
      const translateY = new Animated.Value(0);
      const opacity = new Animated.Value(1);
      const rotate = new Animated.Value(0);
      const scale = new Animated.Value(0);

      // Random values
      const randomX = (Math.random() - 0.5) * 300;
      const randomY = -(Math.random() * 400 + 100);
      const randomRotate = Math.random() * 720;
      const duration = 1000 + Math.random() * 500;
      const color = CONFETTI_COLORS[index % CONFETTI_COLORS.length];
      const size = 6 + Math.random() * 6;

      const animate = () => {
        Animated.parallel([
          Animated.timing(scale, {
            toValue: 1,
            duration: 200,
            useNativeDriver: true,
          }),
          Animated.timing(translateX, {
            toValue: randomX,
            duration: duration,
            useNativeDriver: true,
          }),
          Animated.timing(translateY, {
            toValue: randomY,
            duration: duration,
            useNativeDriver: true,
          }),
          Animated.timing(rotate, {
            toValue: randomRotate,
            duration: duration,
            useNativeDriver: true,
          }),
          Animated.sequence([
            Animated.delay(duration * 0.7),
            Animated.timing(opacity, {
              toValue: 0,
              duration: duration * 0.3,
              useNativeDriver: true,
            }),
          ]),
        ]).start();
      };

      result.push({ translateX, translateY, opacity, rotate, scale, color, size, animate });
    }
    return result;
  }, []);

  return particles;
};

export default function SuccessScreen({ route, navigation }) {
  const insets = useSafeAreaInsets();
  const {
    merchant,
    amount,
    reference,
    transactionId,
    status,
    newBalance,
    type = 'merchant',
    method,
    dateTime,
    upiId,
    currency,
    inrAmount,
  } = route.params;
  const { deductBalance } = useApp();
  const hasDeducted = useRef(false);
  const receiptRef = useRef(null);
  const [isCapturing, setIsCapturing] = useState(false);

  // Animated values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const circleScale = useRef(new Animated.Value(0)).current;
  const checkOpacity = useRef(new Animated.Value(0)).current;
  const checkScale = useRef(new Animated.Value(0.3)).current;
  const amountOpacity = useRef(new Animated.Value(0)).current;
  const amountSlide = useRef(new Animated.Value(20)).current;
  const detailsOpacity = useRef(new Animated.Value(0)).current;
  const buttonOpacity = useRef(new Animated.Value(0)).current;
  const buttonSlide = useRef(new Animated.Value(30)).current;

  // Create confetti particles
  const particles = useConfettiParticles(20);

  const launchConfetti = () => {
    particles.forEach((particle) => {
      particle.animate();
    });
  };

  useEffect(() => {
    // Prevent double calling
    if (hasDeducted.current) return;
    hasDeducted.current = true;

    // Get payment details from route params

    // Step 1 — Screen fade in (0ms)
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();

    // Step 2 — Circle scale in (200ms delay)
    setTimeout(() => {
      Animated.spring(circleScale, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }).start();
    }, 200);

    // Step 3 — Checkmark draw (500ms delay) + haptic feedback
    setTimeout(() => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      Animated.parallel([
        Animated.timing(checkOpacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.spring(checkScale, {
          toValue: 1,
          tension: 80,
          friction: 6,
          useNativeDriver: true,
        }),
      ]).start();
    }, 500);

    // Step 4 — Amount text slides up (700ms delay)
    setTimeout(() => {
      Animated.parallel([
        Animated.timing(amountOpacity, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.timing(amountSlide, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
        }),
      ]).start();
    }, 700);

    // Step 5 — Details fade in (900ms delay)
    setTimeout(() => {
      Animated.timing(detailsOpacity, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }).start();
    }, 900);

    // Step 6 — Buttons slide up (1100ms delay)
    setTimeout(() => {
      Animated.parallel([
        Animated.timing(buttonOpacity, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.timing(buttonSlide, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
        }),
      ]).start();
    }, 1100);

    // Step 7 — Confetti burst (400ms delay)
    setTimeout(() => {
      launchConfetti();
    }, 400);
  }, []);

  const handleShare = async () => {
    if (!receiptRef.current) {
      console.error('receiptRef.current is null at share time');
      // Fallback: React Native Share with plain-text receipt.
      try {
        await Share.open({
          title: 'PRAJWAL Payment Receipt',
          message: buildPlainTextReceipt(),
        });
      } catch (shareError) {
        console.error('Share receipt fallback failed:', shareError.message);
      }
      return;
    }

    // Hide the Share button during capture so it doesn't appear in the screenshot.
    setIsCapturing(true);
    // Wait for layout to settle after isCapturing toggles before capturing.
    // Two chained requestAnimationFrame calls to be safe on Android view flattening.
    await new Promise((resolve) => {
      requestAnimationFrame(() => {
        requestAnimationFrame(resolve);
      });
    });

    try {
      const uri = await captureRef(receiptRef.current, { format: 'png', quality: 0.8 });
      const isAvailable = await Sharing.isAvailableAsync();
      if (isAvailable) {
        await Sharing.shareAsync(uri, { mimeType: 'image/png' });
        return;
      }
      console.error('Sharing not available on this device');
    } catch (captureError) {
      console.error('Receipt capture failed:', captureError.message);
    } finally {
      setIsCapturing(false);
    }

    // Fallback: React Native Share with plain-text receipt.
    try {
      await Share.open({
        title: 'PRAJWAL Payment Receipt',
        message: buildPlainTextReceipt(),
      });
    } catch (shareError) {
      console.error('Share receipt fallback failed:', shareError.message);
    }
  };

  const buildPlainTextReceipt = () => {
    const lines = [
      'PRAJWAL — Payment Receipt',
      '-------------------------',
      `Status: ${status ? String(status).charAt(0).toUpperCase() + String(status).slice(1) : '—'}`,
      `Date / Time: ${dateTime || getCurrentTime()}`,
      `Transaction ID: #${transactionId || '—'}`,
      `Merchant: ${merchant?.name || '—'}`,
      `Method: ${method ? `Wallet (funded by ${method.network} •••• ${method.last4})` : 'Wallet'}`,
      `Amount: ${formatAmount(amount, currency || 'INR')}`,
      inrAmount != null ? `Amount (INR): ${formatAmount(inrAmount, 'INR')}` : null,
      '',
      'PRAJWAL — Secure Payments',
    ].filter(Boolean).join('\n');
    return lines;
  };

  const formatAmount = (val, cur) => {
    const num = Number(val ?? 0);
    if (!Number.isFinite(num)) return '—';
    if (cur === 'INR') {
      return '₹' + num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
    return num.toFixed(2) + ' ' + cur;
  };

  const handleBackToHome = () => {
    navigation.reset({
      index: 0,
      routes: [{ name: 'MainTabs' }],
    });
  };

  const getCurrentTime = () => {
    const now = new Date();
    return now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
  };

  return (
    <View ref={receiptRef} collapsable={false} style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Confetti container - positioned at center screen */}
        <View style={styles.confettiContainer}>
          {particles.map((particle, index) => (
            <Animated.View
              key={index}
              style={{
                position: 'absolute',
                width: particle.size,
                height: particle.size,
                borderRadius: particle.size / 2,
                backgroundColor: particle.color,
                opacity: particle.opacity,
                transform: [
                  { translateX: particle.translateX },
                  { translateY: particle.translateY },
                  { scale: particle.scale },
                  {
                    rotate: particle.rotate.interpolate({
                      inputRange: [0, 360],
                      outputRange: ['0deg', '360deg'],
                    })
                  },
                ],
              }}
            />
          ))}
        </View>

        {/* Checkmark */}
        <View style={styles.checkmarkContainer}>
          {/* Circle */}
          <Animated.View
            style={[
              styles.checkmarkCircle,
              {
                transform: [{ scale: circleScale }],
              },
            ]}
          />

          {/* Checkmark */}
          <Animated.View
            style={[
              styles.checkmarkInner,
              {
                opacity: checkOpacity,
                transform: [{ scale: checkScale }],
              },
            ]}
          >
            <Text style={styles.checkmarkText}>✓</Text>
          </Animated.View>
        </View>

        {/* Success message */}
        <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
          <Animated.View
            style={{
              opacity: amountOpacity,
              transform: [{ translateY: amountSlide }],
            }}
          >
            <Text style={styles.successTitle}>Payment Successful!</Text>
            <Text style={styles.successAmount}>
              ₹{Number(amount ?? 0).toFixed(2)} sent to {merchant?.name}
            </Text>
            {type === 'merchant' && reference && (
              <>
                <Text style={styles.successReference}>Reference: {reference}</Text>
                {newBalance !== undefined && (
                  <Text style={styles.successBalance}>
                    Wallet balance: ₹{Number(newBalance).toLocaleString('en-IN', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </Text>
                )}
              </>
            )}
          </Animated.View>

          {/* Divider */}
          <View style={styles.divider} />

          {/* Transaction details */}
          <Animated.View
            style={{
              opacity: detailsOpacity,
            }}
          >
            <View style={styles.transactionDetails}>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Transaction ID</Text>
                <Text style={styles.detailValue}>#{transactionId}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Time</Text>
                <Text style={styles.detailValue}>Today, {getCurrentTime()}</Text>
              </View>
              <View style={[styles.detailRow, { marginBottom: 0, gap: 16 }]}>
                <Text style={styles.detailLabel}>Method</Text>
                <Text style={[styles.detailValue, { flex: 1, textAlign: 'right' }]}>
                  {method ? `Wallet (funded by ${method.network} •••• ${method.last4})` : 'Wallet'}
                </Text>
              </View>
            </View>
          </Animated.View>

          {/* Buttons */}
          <Animated.View
            style={[
              styles.buttonContainer,
              {
                opacity: buttonOpacity,
                transform: [{ translateY: buttonSlide }],
              },
            ]}
          >
            {!isCapturing && (
              <TouchableOpacity
                style={styles.shareButton}
                onPress={handleShare}
              >
                <ShareIcon size={20} />
                <Text style={styles.shareButtonText}>Share Receipt</Text>
              </TouchableOpacity>
            )}

            <Button
              title="Back to Home"
              onPress={handleBackToHome}
              style={styles.homeButton}
            />
          </Animated.View>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0F2C',
  },
  scrollView: {
    flex: 1,
  },
  confettiContainer: {
    position: 'absolute',
    top: '40%',
    left: '50%',
    width: 0,
    height: 0,
  },
  checkmarkContainer: {
    alignItems: 'center',
    marginTop: 60,
    marginBottom: 32,
  },
  checkmarkCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(39, 174, 96, 0.15)',
    borderWidth: 3,
    borderColor: '#27AE60',
    shadowColor: '#27AE60',
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 10,
  },
  checkmarkInner: {
    position: 'absolute',
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkmarkText: {
    fontSize: 48,
    color: '#27AE60',
    fontWeight: 'bold',
  },
  content: {
    paddingHorizontal: 24,
  },
  successTitle: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 12,
  },
  successAmount: {
    color: '#FFFFFF',
    fontSize: 18,
    textAlign: 'center',
    marginBottom: 4,
  },
  successReference: {
    color: '#8892A4',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 4,
  },
  successBalance: {
    color: '#FFB800',
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 32,
  },
  divider: {
    height: 1,
    backgroundColor: '#1A2235',
    marginBottom: 24,
  },
  transactionDetails: {
    backgroundColor: '#1A2235',
    borderRadius: 16,
    padding: 20,
    marginBottom: 32,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  detailRowLast: {
    marginBottom: 0,
  },
  detailLabel: {
    color: '#8892A4',
    fontSize: 14,
  },
  detailValue: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  buttonContainer: {
    gap: 12,
  },
  shareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: '#FFB800',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  shareButtonText: {
    color: '#FFB800',
    fontSize: 16,
    fontWeight: '600',
  },
  homeButton: {
    marginBottom: 0,
  },
});