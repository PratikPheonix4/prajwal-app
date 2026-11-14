import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  TextInput,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import KeyboardScreen from '../src/components/KeyboardScreen';

export default function PaymentScreen({ route, navigation }) {
  const insets = useSafeAreaInsets();
  const { payUpi: payUpiFlow, refresh } = useApp();

  const merchant = route.params?.merchant || {
    name: "Ram's Handicraft Store",
    upiId: 'ramhandicrafts@upi',
    verified: true,
  };

  const [amount, setAmount] = useState(route.params?.amount || '500');
  const [paymentLoading, setPaymentLoading] = useState(false);

  // Idempotency key for this payment attempt. Regenerated on each new attempt
  // so a retry after failure is treated as a fresh payment.
  const idempotencyKey = useCallback(() => `upi_${Math.random().toString(36).substr(2, 12)}_${Date.now()}`, []);

  const handlePayment = async () => {
    const amountNum = parseFloat(amount);
    if (!amount || !Number.isFinite(amountNum) || amountNum <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }

    try {
      setPaymentLoading(true);

      const result = await payUpiFlow({
        upiId: merchant?.upiId || 'unknown@upi',
        merchantName: merchant?.name || 'Merchant',
        amountInr: amountNum,
        idempotencyKey: idempotencyKey(),
      });

      // payUpiFlow already called refresh(); navigate to success with the
      // values returned by the backend (no fee on UPI scans).
      navigation.navigate('Success', {
        merchant,
        amount: result.amountInr,
        reference: result.reference,
        transactionId: result.transactionId,
        status: result.status,
        newBalance: result.newBalance,
        type: 'merchant',
      });
    } catch (error) {
      console.error('Payment error:', error.status, error.message);
      if (error.message === 'Insufficient balance, add money') {
        Alert.alert(
          'Insufficient balance',
          'Your wallet balance is too low. Add money to complete this payment.',
          [
            { text: 'Add Money', onPress: () => navigation.navigate('Wallet') },
            { text: 'Cancel', style: 'cancel' },
          ]
        );
      } else {
        Alert.alert(
          'Payment Failed',
          error.message || 'Something went wrong. Please try again.'
        );
      }
    } finally {
      setPaymentLoading(false);
    }
  };

  return (
    <KeyboardScreen
      style={[styles.container, { paddingTop: insets.top }]}
      contentContainerStyle={{ paddingBottom: insets.bottom + 16, paddingHorizontal: 20 }}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Pay Merchant</Text>
        <View style={styles.demoBadge}>
          <Text style={styles.demoBadgeText}>UPI</Text>
        </View>
      </View>

      {/* Merchant Card */}
        <View style={styles.merchantCard}>
          <View style={styles.merchantIcon}>
            <Text style={styles.merchantIconText}>🏪</Text>
          </View>
          <View style={styles.merchantInfo}>
            <Text style={styles.merchantName}>{merchant.name}</Text>
            {merchant.verified && (
              <Text style={styles.merchantVerified}>✓ Verified UPI Merchant</Text>
            )}
            <Text style={styles.merchantUpi}>{merchant.upiId}</Text>
          </View>
        </View>

        {/* Amount Input (INR only, no fee on UPI scans) */}
        <View style={styles.amountSection}>
          <Text style={styles.label}>Amount (₹)</Text>
          <View style={styles.amountInputContainer}>
            <Text style={styles.rupeeSymbol}>₹</Text>
            <TextInput
              style={styles.amountInput}
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
              placeholder="0"
              placeholderTextColor="#8892A4"
            />
          </View>
          <Text style={styles.hint}>No fee on UPI scans. Amount debited from your wallet.</Text>
        </View>

      {/* Pay Button */}
      <View style={styles.payButtonContainer}>
        <TouchableOpacity
          style={[
            styles.payButton,
            paymentLoading && styles.payButtonDisabled,
          ]}
          onPress={handlePayment}
          disabled={paymentLoading}
        >
          {paymentLoading ? (
            <ActivityIndicator color="#0A0F2C" size="small" />
          ) : (
            <Text style={styles.payButtonText}>
              PAY ₹{amount}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0F2C',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  backButton: {
    padding: 8,
  },
  backArrow: {
    color: '#FFFFFF',
    fontSize: 24,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  demoBadge: {
    backgroundColor: '#27AE60',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  demoBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  merchantCard: {
    backgroundColor: '#1A2235',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  merchantIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#252B4C',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  merchantIconText: {
    fontSize: 24,
  },
  merchantInfo: {
    flex: 1,
  },
  merchantName: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 2,
  },
  merchantVerified: {
    color: '#27AE60',
    fontSize: 12,
    marginBottom: 2,
  },
  merchantUpi: {
    color: '#8892A4',
    fontSize: 12,
  },
  amountSection: {
    marginBottom: 20,
  },
  label: {
    color: '#8892A4',
    fontSize: 13,
    marginBottom: 8,
  },
  amountInputContainer: {
    backgroundColor: '#1A2235',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#FFB800',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  rupeeSymbol: {
    color: '#FFB800',
    fontSize: 24,
    fontWeight: '700',
    marginRight: 8,
  },
  amountInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '700',
    paddingVertical: 16,
  },
  hint: {
    color: '#8892A4',
    fontSize: 12,
    marginTop: 8,
  },
  payButtonContainer: {
    paddingHorizontal: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#1E2A45',
  },
  payButton: {
    backgroundColor: '#FFB800',
    borderRadius: 16,
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  payButtonDisabled: {
    opacity: 0.6,
  },
  payButtonText: {
    color: '#0A0F2C',
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 1,
  },
});
