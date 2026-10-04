import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Dimensions, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { Button } from '../components/UI';

const screenWidth = Dimensions.get('window').width;
const screenHeight = Dimensions.get('window').height;
const FRAME_SIZE = 260;
const BOTTOM_SHEET_HEIGHT = 280;
const USABLE_HEIGHT = screenHeight - BOTTOM_SHEET_HEIGHT;
const FRAME_TOP = (USABLE_HEIGHT - FRAME_SIZE) / 2;
const FRAME_LEFT = (screenWidth - FRAME_SIZE) / 2;

export default function ScannerScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const scanAnim = useRef(new Animated.Value(0)).current;

  console.log('Camera permission status:', permission?.status);

  useEffect(() => {
    const scanAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(scanAnim, {
          toValue: 1,
          duration: 1800,
          useNativeDriver: true,
        }),
        Animated.timing(scanAnim, {
          toValue: 0,
          duration: 1800,
          useNativeDriver: true,
        }),
      ])
    );
    scanAnimation.start();

    return () => scanAnimation.stop();
  }, []);

  useFocusEffect(
    useCallback(() => {
      // Reset scanner every time screen comes into focus
      setScanned(false);
      return () => {
        // cleanup when leaving screen
        setScanned(false);
      };
    }, [])
  );

  const handleBarCodeScanned = ({ data }) => {
    if (scanned) return;

    // Ignore Expo and non-UPI QR codes silently
    if (!data || !data.startsWith('upi://')) {
      return; // Don't show alert, just ignore
    }

    setScanned(true);

    // Parse UPI QR string
    // Format: upi://pay?pa=ID&pn=NAME&am=AMOUNT
    try {
      const url = new URL(data);
      const upiId = url.searchParams.get('pa') || '';
      const merchantName = url.searchParams.get('pn') || 'Unknown Merchant';
      const amount = url.searchParams.get('am') || '';

      // Navigate to payment screen
      navigation.navigate('Payment', {
        merchant: {
          name: decodeURIComponent(merchantName),
          upiId,
          verified: true,
        },
        amount,
      });
    } catch (e) {
      // Not a UPI QR - show alert
      Alert.alert(
        'Invalid QR Code',
        'This does not appear to be a UPI QR code. Please try again.',
        [{ text: 'OK', onPress: () => setScanned(false) }]
      );
    }
  };

  const handleDemoMerchant = () => {
    navigation.navigate('Payment', {
      merchant: {
        name: "Ram's Handicraft Store",
        upiId: 'ramhandicrafts@upi',
        verified: true,
        location: 'Puri',
      },
      amount: '500',
    });
  };

  const handleManualEntry = () => {
    navigation.navigate('ManualEntry');
  };

  if (!permission) {
    return <View style={styles.container} />;
  }

  if (!permission.granted) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.permissionCard}>
          <Text style={styles.permissionIcon}>📷</Text>
          <Text style={styles.permissionTitle}>Camera Access Needed</Text>
          <Text style={styles.permissionBody}>Allow PRAJWAL to scan UPI QR codes</Text>
          <Button title="Grant Permission" onPress={requestPermission} style={styles.permissionButton} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Camera View - Full screen background */}
      <CameraView
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: screenWidth,
          height: screenHeight,
        }}
        facing="back"
        onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
        barcodeScannerSettings={{
          barcodeTypes: ['qr'],
        }}
      />

      {/* Top overlay */}
      <View style={[styles.overlayTop, { height: FRAME_TOP }]} />

      {/* Left overlay */}
      <View style={[styles.overlayLeft, { top: FRAME_TOP, width: FRAME_LEFT, height: FRAME_SIZE }]} />

      {/* Right overlay */}
      <View style={[styles.overlayRight, { top: FRAME_TOP, right: 0, width: FRAME_LEFT, height: FRAME_SIZE }]} />

      {/* Bottom overlay */}
      <View style={[styles.overlayBottom, { top: FRAME_TOP + FRAME_SIZE }]} />

      {/* Gold corner brackets */}
      <View style={[styles.corner, styles.cornerTopLeft, { top: FRAME_TOP, left: FRAME_LEFT }]} />
      <View style={[styles.corner, styles.cornerTopRight, { top: FRAME_TOP, right: FRAME_LEFT }]} />
      <View style={[styles.corner, styles.cornerBottomLeft, { top: FRAME_TOP + FRAME_SIZE - 30, left: FRAME_LEFT }]} />
      <View style={[styles.corner, styles.cornerBottomRight, { top: FRAME_TOP + FRAME_SIZE - 30, right: FRAME_LEFT }]} />

      {/* Animated scanning line */}
      <Animated.View
        style={{
          position: 'absolute',
          height: 2,
          backgroundColor: '#FFB800',
          shadowColor: '#FFB800',
          shadowOffset: { width: 0, height: 0 },
          shadowOpacity: 0.9,
          shadowRadius: 6,
          elevation: 5,
          left: FRAME_LEFT + 8,
          width: FRAME_SIZE - 16,
          top: FRAME_TOP,
          transform: [
            {
              translateY: scanAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [0, FRAME_SIZE - 4],
              }),
            },
          ],
        }}
      />

      {/* Scanner Text */}
      <View style={[styles.scannerTextContainer, { top: FRAME_TOP + 280 }]}>
        <Text style={styles.scannerText}>Point at any UPI QR code</Text>
        <Text style={styles.scannerSubtext}>Works at 55M+ merchants across India</Text>
      </View>

      {/* Bottom Sheet */}
      <View style={[styles.bottomSheet, { paddingBottom: insets.bottom + 20 }]}>
        <View style={styles.bottomSheetHandle} />
        <Text style={styles.bottomSheetTitle}>Choose Payment Method</Text>

        <Button
          title="Use Demo Merchant →"
          onPress={handleDemoMerchant}
          style={styles.primaryButton}
        />

        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={handleManualEntry}
        >
          <Text style={styles.secondaryButtonText}>Enter UPI ID manually</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0F2C',
  },
  overlayTop: {
    position: 'absolute',
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  overlayLeft: {
    position: 'absolute',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  overlayRight: {
    position: 'absolute',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  overlayBottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  corner: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderColor: '#FFB800',
    borderWidth: 3,
  },
  cornerTopLeft: {
    borderBottomWidth: 0,
    borderRightWidth: 0,
    borderTopLeftRadius: 4,
  },
  cornerTopRight: {
    borderBottomWidth: 0,
    borderLeftWidth: 0,
    borderTopRightRadius: 4,
  },
  cornerBottomLeft: {
    borderTopWidth: 0,
    borderRightWidth: 0,
    borderBottomLeftRadius: 4,
  },
  cornerBottomRight: {
    borderTopWidth: 0,
    borderLeftWidth: 0,
    borderBottomRightRadius: 4,
  },
  scanningLine: {
    position: 'absolute',
    height: 2,
    backgroundColor: '#FFB800',
    shadowColor: '#FFB800',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 8,
  },
  scannerTextContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  scannerText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
    textShadowColor: 'rgba(0, 0, 0, 0.8)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  scannerSubtext: {
    color: '#8892A4',
    fontSize: 14,
  },
  permissionCard: {
    backgroundColor: '#1A2235',
    borderRadius: 20,
    padding: 32,
    margin: 24,
    alignItems: 'center',
  },
  permissionIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  permissionTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  permissionBody: {
    color: '#8892A4',
    fontSize: 16,
    marginBottom: 24,
    textAlign: 'center',
  },
  permissionButton: {
    width: '100%',
  },
  bottomSheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#1A2235',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
  },
  bottomSheetHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#252B4C',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  bottomSheetTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 20,
    textAlign: 'center',
  },
  primaryButton: {
    marginBottom: 12,
  },
  secondaryButton: {
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#FFB800',
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: '#FFB800',
    fontSize: 16,
    fontWeight: '600',
  },
});
