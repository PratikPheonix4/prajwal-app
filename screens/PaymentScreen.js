import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  TextInput,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { getLiveRates } from '../services/api';

const CURRENCIES = [
  { code: 'USD', flag: '🇺🇸' },
  { code: 'GBP', flag: '🇬🇧' },
  { code: 'EUR', flag: '🇪🇺' },
  { code: 'AED', flag: '🇦🇪' },
  { code: 'SGD', flag: '🇸🇬' },
  { code: 'AUD', flag: '🇦🇺' },
];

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
  const [selectedCurrency, setSelectedCurrency] = useState('USD');
  const [rates, setRates] = useState(null);
  const [ratesLoading, setRatesLoading] = useState(true);

  // Idempotency key for this payment attempt. Regenerated on each new attempt
  // so a retry after failure is treated as a fresh payment.
  const idempotencyKey = useCallback(() => `upi_${Math.random().toString(36).substr(2, 12)}_${Date.now()}`, []);

  useEffect(() => {
    const fetchRates = async () => {
      try {
        const data = await getLiveRates();
        setRates(data.rates);
      } catch (error) {
        console.error('Failed to fetch rates:', error);
      } finally {
        setRatesLoading(false);
      }
    };
    fetchRates();
  }, []);

  const currentRate = rates ? rates[selectedCurrency] : null;

  const convertedAmount = currentRate && amount
    ? (parseFloat(amount) * currentRate.withFee).toFixed(2)
    : '...';

  const displayRate = currentRate
    ? (1 / currentRate.rate).toFixed(2)
    : '...';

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
    <View style={[styles.container, { paddingTop: insets.top }]}>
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

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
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

        {/* Currency Selector */}
        <View style={styles.currencySection}>
          <Text style={styles.label}>Select Your Currency</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.currencyRow}>
              {CURRENCIES.map((currency) => (
                <TouchableOpacity
                  key={currency.code}
                  style={[
                    styles.currencyPill,
                    selectedCurrency === currency.code && styles.currencyPillActive,
                  ]}
                  onPress={() => setSelectedCurrency(currency.code)}
                >
                  <Text style={styles.currencyFlag}>{currency.flag}</Text>
                  <Text style={[
                    styles.currencyCode,
                    selectedCurrency === currency.code && styles.currencyCodeActive,
                  ]}>
                    {currency.code}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        </View>

        {/* Conversion Card (informational only — not sent to backend) */}
        <View style={styles.conversionCard}>
          {ratesLoading ? (
            <ActivityIndicator color="#FFB800" size="small" />
          ) : (
            <>
              <View style={styles.conversionRow}>
                <Text style={styles.conversionLabel}>You pay</Text>
                <Text style={styles.conversionAmount}>
                  {convertedAmount} {selectedCurrency}
                </Text>
              </View>
              <Text style={styles.conversionArrow}>→</Text>
              <View style={styles.conversionRow}>
                <Text style={styles.conversionLabel}>They receive</Text>
                <Text style={styles.conversionAmount}>
                  {parseFloat(amount || 0).toFixed(2)} INR
                </Text>
              </View>
              <View style={styles.divider} />
              <Text style={styles.rateText}>
                Rate: 1 {selectedCurrency} = ₹{displayRate} INR
              </Text>
              <Text style={styles.rateText}>
                PRAJWAL fee: {currentRate ? (parseFloat(amount || 0) * currentRate.rate * 0.017).toFixed(2) : '...'} INR (1.7%)
              </Text>
              <Text style={styles.rateTextBold}>
                Total: {convertedAmount} {selectedCurrency}
              </Text>
            </>
          )}
        </View>

      </ScrollView>

      {/* Pay Button */}
      <View style={[styles.payButtonContainer, { paddingBottom: insets.bottom + 16 }]}>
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
    </View>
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
  currencySection: {
    marginBottom: 20,
  },
  currencyRow: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 4,
  },
  currencyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1A2235',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#252B4C',
    gap: 6,
  },
  currencyPillActive: {
    backgroundColor: '#FFB800',
    borderColor: '#FFB800',
  },
  currencyFlag: {
    fontSize: 16,
  },
  currencyCode: {
    color: '#8892A4',
    fontSize: 13,
    fontWeight: '600',
  },
  currencyCodeActive: {
    color: '#0A0F2C',
  },
  conversionCard: {
    backgroundColor: '#1A2235',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
  },
  conversionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  conversionLabel: {
    color: '#8892A4',
    fontSize: 14,
  },
  conversionAmount: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  conversionArrow: {
    color: '#FFB800',
    fontSize: 20,
    textAlign: 'center',
    marginVertical: 8,
  },
  divider: {
    height: 1,
    backgroundColor: '#252B4C',
    marginVertical: 10,
  },
  rateText: {
    color: '#8892A4',
    fontSize: 12,
    marginBottom: 2,
  },
  rateTextBold: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
    marginTop: 4,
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
