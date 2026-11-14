import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, Animated,
  TextInput, ActivityIndicator
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { getLiveRates, getStats } from '../services/api';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';

const CURRENCY_SYMBOLS = { USD: '$', GBP: '£', EUR: '€', AED: 'د.إ', SGD: 'SGD ', AUD: '$' };
const NAVY = '#0A0F2C';
const MUTED = '#8A97B5';
const CARD_BG = '#1A2235';
const BORDER = '#252B4C';
const GREEN = '#27AE60';
const GOLD = '#FFB800';

export default function EnterAmountScreen({ route, navigation }) {
  const insets = useSafeAreaInsets();
  const { balance } = useApp();

  /* ── Merchant identity from the scanned static QR ─────────────────── */
  const merchant = route.params?.merchant || {};
  const initials = (merchant.name || '')
    .split(' ')
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase() || '??';

  const isUnresolved = !merchant.name || merchant.name === 'Unknown Merchant';
  const displayName = isUnresolved ? (merchant.upiId || 'Unknown Merchant') : merchant.name;
  const isVerified = merchant.verified === true;

  /* ── Amount state — calculator style, digits only ─────────────────── */
  const [amountText, setAmountText] = useState('');
  const currentAmount = parseFloat(amountText || '0');
  const isAmountValid = Number.isFinite(currentAmount) && currentAmount > 0;
  const insufficientBalance = isAmountValid && (balance ?? 0) < currentAmount;

  const handleAmountChange = (text) => {
    // Digits only, strip leading zeros, cap at 7 digits.
    const digits = text.replace(/\D/g, '');
    let cleaned = digits.replace(/^0+/, '');
    if (cleaned.length > 7) cleaned = cleaned.slice(0, 7);
    setAmountText(cleaned);
  };

  const handleQuickAmount = (amount) => {
    setAmountText(String(amount));
  };

  const QUICK_AMOUNTS = [100, 500, 1000, 2000, 5000];

  /* ── Live FX (fetched once on mount; recomputed as the amount changes) ─ */
  const [homeCurrency, setHomeCurrency] = useState('USD');
  const [rates, setRates] = useState(null);
  const [ratesLoading, setRatesLoading] = useState(true);
  const [rateError, setRateError] = useState(false);
  const [foreignAmount, setForeignAmount] = useState(0);
  const [markedUpRate, setMarkedUpRate] = useState(0);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setRatesLoading(true);
      setRateError(false);
      try {
        const [statsRes, ratesRes] = await Promise.all([getStats(), getLiveRates()]);
        if (cancelled) return;
        if (statsRes.success && statsRes.stats?.homeCurrency) {
          setHomeCurrency(statsRes.stats.homeCurrency);
        }
        const processed = ratesRes.rates || {};
        setRates(processed);
        recomputeFX(processed);
      } catch (e) {
        if (cancelled) return;
        console.error('FX load failed:', e);
        setRateError(true);
      } finally {
        if (!cancelled) setRatesLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, []);

  const recomputeFX = useCallback((processed) => {
    const currencyRate = processed[homeCurrency];
    if (currencyRate) {
      setForeignAmount(currentAmount * currencyRate.withFee);
      setMarkedUpRate(1 / currencyRate.withFee);
    }
  }, [currentAmount, homeCurrency]);

  useEffect(() => {
    if (!rates) return;
    recomputeFX(rates);
  }, [rates, recomputeFX]);

  useEffect(() => {
    if (ratesLoading || rateError) return;
    Animated.timing(fadeAnim, { toValue: 1, duration: 200, useNativeDriver: true }).start();
  }, [ratesLoading, rateError, fadeAnim]);

  useEffect(() => {
    if (!ratesLoading) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1, duration: 900, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 0.4, duration: 900, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [ratesLoading, pulseAnim]);

  const symbol = CURRENCY_SYMBOLS[homeCurrency] || homeCurrency + ' ';
  const foreignFormatted = foreignAmount.toFixed(2);
  const rateFormatted = markedUpRate.toFixed(2);
  const inrFormatted = isAmountValid
    ? '₹' + currentAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : '₹0.00';

  /* ── Continue → Confirm Payment ───────────────────────────────────── */
  const handleContinuePress = () => {
    if (!isAmountValid || insufficientBalance) return;
    navigation.navigate('PaymentConfirm', {
      merchant: {
        name: displayName,
        upiId: merchant.upiId,
        verified: isVerified,
      },
      amount: amountText,
    });
  };

  /* ── Render ───────────────────────────────────────────────────────── */
  if (!merchant.upiId) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorTitle}>Invalid merchant</Text>
        <Text style={styles.errorBody}>This QR code does not carry a merchant UPI ID. Please scan again.</Text>
        <TouchableOpacity style={styles.errorButton} onPress={() => navigation.goBack()} activeOpacity={0.85}>
          <Text style={styles.errorButtonText}>Scan Again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.content, { paddingTop: insets.top }]}>
        {/* Header */}
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Text style={styles.backArrow}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Enter Amount</Text>
        </View>

        {/* Merchant identity — exactly like Confirm Payment */}
        <View style={styles.merchantCard}>
          <View style={styles.merchantHeader}>
            <View style={styles.merchantNameWrapper}>
              {isUnresolved ? (
                <View style={styles.tagRow}>
                  <Text style={styles.vpaText}>{displayName}</Text>
                  <Text style={styles.merchantTag}>merchant</Text>
                </View>
              ) : (
                <Text style={styles.merchantName}>{displayName}</Text>
              )}
              {isVerified && <Text style={styles.verifiedBadge}>✓ Verified</Text>}
            </View>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
          </View>
          <View style={styles.merchantUpiRow}>
            <Text style={styles.upiLabel}>UPI ID</Text>
            <Text style={styles.upiValue}>{merchant.upiId}</Text>
          </View>
        </View>

        {/* Amount — big calculator-style display with fixed ₹ prefix */}
        <View style={styles.amountSection}>
          <View style={styles.displayRow}>
            <Text style={styles.rupeePrefix}>₹</Text>
            <TextInput
              style={styles.amountDisplay}
              value={amountText}
              onChangeText={handleAmountChange}
              keyboardType="numeric"
              placeholder="0"
              placeholderTextColor="#4B5563"
              maxLength={7}
            />
          </View>
          {insufficientBalance && (
            <View style={styles.insufficientRow}>
              <Text style={styles.insufficientText}>Amount exceeds your wallet balance</Text>
            </View>
          )}
          {ratesLoading ? (
            <View style={styles.skeletonRow}>
              <View style={[styles.skeletonBar, { opacity: pulseAnim }]} />
              <View style={[styles.skeletonBarSmall, { opacity: pulseAnim }]} />
            </View>
          ) : (
            <Animated.View style={{ opacity: fadeAnim }}>
              <View style={styles.previewRow}>
                <Text style={styles.previewLabel}>You pay</Text>
                <Text style={styles.previewAmount}>{symbol}{foreignFormatted}</Text>
              </View>
              <View style={styles.previewRow}>
                <Text style={styles.previewLabel}>to merchant</Text>
                <Text style={styles.previewAmount}>{inrFormatted}</Text>
              </View>
            </Animated.View>
          )}
          <View style={styles.rateRow}>
            <TouchableOpacity onPress={undefined} style={styles.rateTouch} disabled>
              <Animated.View style={{ opacity: fadeAnim }}>
                <Text style={styles.rateText}>1 {homeCurrency} = ₹{rateFormatted}</Text>
              </Animated.View>
            </TouchableOpacity>
          </View>
        </View>

        {/* Quick amounts */}
        <View style={styles.quickSection}>
          <Text style={styles.quickLabel}>Quick amounts</Text>
          <View style={styles.quickRow}>
            {QUICK_AMOUNTS.map((amount) => (
              <TouchableOpacity
                key={amount}
                style={[styles.quickPill, amountText === String(amount) && styles.quickPillSelected]}
                onPress={() => handleQuickAmount(amount)}
              >
                <Text style={[styles.quickText, amountText === String(amount) && styles.quickTextSelected]}>
                  ₹{amount}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Continue button */}
        <View style={styles.buttonRow}>
          <TouchableOpacity
            style={[
              styles.continueButton,
              (!isAmountValid || insufficientBalance) && styles.continueButtonDisabled,
            ]}
            onPress={handleContinuePress}
            activeOpacity={0.85}
            disabled={!isAmountValid || insufficientBalance}
          >
            <LinearGradient colors={['#FFC933', '#D4AF37']} style={styles.buttonGradient}>
              <Text style={styles.buttonText}>Continue →</Text>
            </LinearGradient>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.cancelButton}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: NAVY,
  },
  content: {
    paddingHorizontal: 20,
  },
  errorContainer: {
    flex: 1,
    backgroundColor: NAVY,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingTop: 60,
  },
  errorTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 8,
  },
  errorBody: {
    color: MUTED,
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 24,
  },
  errorButton: {
    backgroundColor: GOLD,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 32,
    alignItems: 'center',
  },
  errorButtonText: {
    color: NAVY,
    fontSize: 16,
    fontWeight: '800',
  },
  /* Header */
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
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
    marginLeft: 4,
  },
  /* Merchant card — same look as Confirm Payment */
  merchantCard: {
    backgroundColor: CARD_BG,
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: BORDER,
  },
  merchantHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  merchantNameWrapper: {
    flex: 1,
    marginRight: 10,
  },
  tagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  vpaText: {
    color: MUTED,
    fontSize: 18,
    fontWeight: '600',
  },
  merchantTag: {
    backgroundColor: 'rgba(255, 184, 0, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255, 184, 0, 0.4)',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  merchantName: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
  },
  verifiedBadge: {
    color: GREEN,
    fontSize: 11,
    fontWeight: '700',
    marginLeft: 6,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: GOLD,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: NAVY,
    fontSize: 18,
    fontWeight: '800',
  },
  merchantUpiRow: {
    marginTop: 6,
  },
  upiLabel: {
    color: MUTED,
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  upiValue: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '500',
    fontFamily: 'monospace',
  },
  /* Amount section */
  amountSection: {
    marginBottom: 20,
  },
  displayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111827',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BORDER,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  rupeePrefix: {
    color: GOLD,
    fontSize: 34,
    fontWeight: '800',
    marginRight: 4,
  },
  amountDisplay: {
    color: '#FFFFFF',
    fontSize: 40,
    fontWeight: '800',
    letterSpacing: -0.5,
    flex: 1,
  },
  insufficientRow: {
    marginTop: 8,
    alignItems: 'center',
  },
  insufficientText: {
    color: '#FF4444',
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  previewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  previewLabel: {
    color: MUTED,
    fontSize: 13,
    fontWeight: '600',
  },
  previewAmount: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  rateRow: {
    marginTop: 10,
  },
  rateTouch: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rateText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  /* Quick amounts */
  quickSection: {
    marginBottom: 24,
  },
  quickLabel: {
    color: MUTED,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 10,
  },
  quickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  quickPill: {
    backgroundColor: '#1E2A45',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#252B4C',
  },
  quickPillSelected: {
    borderColor: '#FFB800',
    backgroundColor: '#FFB80020',
  },
  quickText: {
    color: '#8892A4',
    fontSize: 14,
    fontWeight: '600',
  },
  quickTextSelected: {
    color: '#0A0F2C',
  },
  /* Continue button */
  buttonRow: {
    marginBottom: 16,
  },
  continueButton: {
    borderRadius: 16,
    overflow: 'hidden',
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  continueButtonDisabled: {
    opacity: 0.5,
  },
  buttonGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: 56,
  },
  buttonText: {
    color: NAVY,
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  cancelButton: {
    marginTop: 10,
  },
  cancelText: {
    color: MUTED,
    fontSize: 15,
    fontWeight: '600',
  },
  /* Skeleton shimmer */
  skeletonRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  skeletonBar: {
    width: 120,
    height: 48,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 24,
  },
  skeletonBarSmall: {
    width: 60,
    height: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 10,
  },
});
