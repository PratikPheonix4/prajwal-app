import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, Animated,
  Modal, BackHandler, ActivityIndicator
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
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

// pay-upi (merchant payments) charges 0% fee — matches backend pay-upi endpoint.
const MERCHANT_PAY_FEE_PERCENT = 0;

export default function PaymentConfirmScreen({ route, navigation }) {
  const insets = useSafeAreaInsets();
  const { payUpi: payUpiFlow, balance } = useApp();

  /* ── PART 1: amount pass-through & guard ────────────────────────── */
  const merchant = route.params?.merchant || {};
  const rawAmount = route.params?.amount;
  const amountInr = Number(rawAmount);
  const isAmountValid = Number.isFinite(amountInr) && amountInr > 0;

  const inrFormatted = isAmountValid
    ? '₹' + amountInr.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : '₹0.00';

  /* ── PART 2: live FX preview ────────────────────────────────────── */
  const [homeCurrency, setHomeCurrency] = useState('USD');
  const [rates, setRates] = useState(null);
  const [ratesLoading, setRatesLoading] = useState(true);
  const [rateError, setRateError] = useState(false);
  const [foreignAmount, setForeignAmount] = useState(0);
  const [markedUpRate, setMarkedUpRate] = useState(0);
  const [showRateExplainer, setShowRateExplainer] = useState(false);

  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(0.4)).current;

  // Derived display values
  const initials = (merchant.name || '')
    .split(' ')
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase() || '??';

  const isUnresolved = !merchant.name || merchant.name === 'Unknown Merchant';
  const displayName = isUnresolved ? (merchant.upiId || 'Unknown Merchant') : merchant.name;
  const symbol = CURRENCY_SYMBOLS[homeCurrency] || homeCurrency + ' ';
  // PART 4: never default verified to true — only show if the backend actually returned it.
  const isVerified = merchant.verified === true;

  // Fee derived from backend logic (0% for pay-upi merchant payments).
  const feeInr = amountInr * (MERCHANT_PAY_FEE_PERCENT / 100);
  const showFeesBadge = feeInr === 0;

  // Load funding currency + live FX rates on mount and on every focus return.
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      const load = async () => {
        setRatesLoading(true);
        setRateError(false);
        try {
          const [statsRes, ratesRes] = await Promise.all([
            getStats(),
            getLiveRates(),
          ]);
          if (cancelled) return;
          if (statsRes.success && statsRes.stats?.homeCurrency) {
            setHomeCurrency(statsRes.stats.homeCurrency);
          }
          const processed = ratesRes.rates || {};
          setRates(processed);
          const currencyRate = processed[homeCurrency];
          if (currencyRate) {
            setForeignAmount(amountInr * currencyRate.withFee);
            setMarkedUpRate(1 / currencyRate.withFee);
          }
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
    }, [amountInr])
  );

  // Fade the real numbers in once FX loads (quick fade/count-up, 150–250ms).
  useEffect(() => {
    if (ratesLoading || rateError) return;
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, [ratesLoading, rateError, fadeAnim]);

  // Shimmer pulse while FX is loading.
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

  const foreignFormatted = foreignAmount.toFixed(2);
  const rateFormatted = markedUpRate.toFixed(2);

  /* ── PART 3: bottom-sheet confirmation ──────────────────────────── */
  const [showSheet, setShowSheet] = useState(false);
  const [sheetLoading, setSheetLoading] = useState(false);
  const [sheetError, setSheetError] = useState(null);

  const sheetAnim = useRef(new Animated.Value(0)).current;

  const insufficientBalance = isAmountValid && balance < amountInr;

  // Open bottom sheet on Confirm & Pay.
  const handleConfirmPress = () => {
    if (!isAmountValid) return;
    setSheetError(null);
    setSheetLoading(false);
    setShowSheet(true);
    Animated.timing(sheetAnim, {
      toValue: 1,
      duration: 250,
      useNativeDriver: true,
    }).start();
  };

  // Actual pay-upi API call from inside the sheet.
  const handleSheetPay = async () => {
    if (!isAmountValid || insufficientBalance || sheetLoading) return;
    setSheetLoading(true);
    setSheetError(null);
    try {
      const result = await payUpiFlow({
        upiId: merchant.upiId || 'unknown@upi',
        merchantName: merchant.name || 'Merchant',
        amountInr,
        idempotencyKey: `upi_${Math.random().toString(36).substr(2, 12)}_${Date.now()}`,
      });
      setSheetLoading(false);
      setShowSheet(false);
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
      setSheetLoading(false);
      if (error.message === 'Insufficient balance, add money') {
        setSheetError('Insufficient balance. Add money to complete this payment.');
      } else {
        setSheetError(error.message || 'Payment failed. Please try again.');
      }
    }
  };

  const handleDismissSheet = () => {
    setShowSheet(false);
    setSheetError(null);
    setSheetLoading(false);
  };

  // Android back button: dismiss sheet without charging.
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (showSheet) {
        handleDismissSheet();
        return true;
      }
      return false;
    });
    return () => subscription.remove();
  }, [showSheet, handleDismissSheet]);

  /* ── Render ─────────────────────────────────────────────────────── */

  // PART 1: amount invalid → error state, no "You pay", no confirm button.
  if (!isAmountValid) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorTitle}>Couldn't read the payment amount.</Text>
        <Text style={styles.errorBody}>Please scan the QR code again.</Text>
        <TouchableOpacity
          style={styles.errorButton}
          onPress={() => navigation.goBack()}
          activeOpacity={0.85}
        >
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
          <Text style={styles.headerTitle}>Confirm Payment</Text>
        </View>

        {/* PART 4: Merchant identity — tightened spacing, verified only from real flag */}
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
              {isVerified && (
                <Text style={styles.verifiedBadge}>✓ Verified</Text>
              )}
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

        {/* PART 2: "You pay" amount — live FX, skeleton while loading, faded in when ready */}
        <View style={styles.amountSection}>
          <View style={styles.youPayRow}>
            <Text style={styles.youPayLabel}>You pay</Text>
            {ratesLoading ? (
              <View style={styles.skeletonRow}>
                <View style={[styles.skeletonBar, { opacity: pulseAnim }]} />
                <View style={[styles.skeletonBarSmall, { opacity: pulseAnim }]} />
              </View>
            ) : (
              <Animated.View style={{ opacity: fadeAnim }}>
                <Text style={styles.foreignAmount}>
                  {symbol}{foreignFormatted}
                </Text>
              </Animated.View>
            )}
          </View>
          <Animated.View style={{ opacity: fadeAnim }}>
            <Text style={styles.inrAmount}>
              {inrFormatted} to merchant
            </Text>
          </Animated.View>
        </View>

        {/* Divider */}
        <View style={styles.divider} />

        {/* PART 2: Rate disclosure — tappable explainer, marked-up rate (never raw mid-market) */}
        <View style={styles.rateRow}>
          <TouchableOpacity onPress={() => setShowRateExplainer(!showRateExplainer)} style={styles.rateTouch}>
            <Animated.View style={{ opacity: fadeAnim }}>
              <Text style={styles.rateText}>1 {homeCurrency} = ₹{rateFormatted}</Text>
              <Ionicons name="information-circle-outline" size={16} color={MUTED} />
            </Animated.View>
          </TouchableOpacity>
          {showRateExplainer && (
            <View style={styles.explainer}>
              <Text style={styles.explainerText}>Includes Prajwal's exchange margin. No separate fees.</Text>
            </View>
          )}
          {rateError && !ratesLoading && (
            <Text style={styles.rateDelayed}>Rate may be delayed</Text>
          )}
        </View>

        {/* PART 4: Zero fees badge — derived from fee logic, not hardcoded */}
        {showFeesBadge && (
          <View style={styles.feesBadge}>
            <Text style={styles.feesText}>Rs 0 fees</Text>
          </View>
        )}

        {/* PART 4: Payment method preview row (balance preview; sheet is the real confirmation) */}
        <View style={styles.methodRow}>
          <View style={styles.methodLeft}>
            <Text style={styles.methodLabel}>Paying from</Text>
            <Text style={styles.methodValue}>Prajwal Wallet</Text>
          </View>
          <View style={styles.methodRight}>
            <Text style={styles.balanceLabel}>Balance:</Text>
            <Text style={styles.balanceValue}>
              ₹{balance.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </Text>
          </View>
        </View>

        {/* PART 3: Confirm button — opens bottom sheet instead of charging directly.
             Disabled if amount is invalid (guard above already prevents this screen,
             but keep the guard here too for safety). */}
        <View style={styles.buttonRow}>
          <TouchableOpacity
            style={[styles.confirmButton, !isAmountValid && styles.confirmButtonDisabled]}
            onPress={handleConfirmPress}
            activeOpacity={0.85}
            disabled={!isAmountValid}
          >
            <LinearGradient colors={['#FFC933', '#D4AF37']} style={styles.buttonGradient}>
              <View style={styles.buttonContent}>
                <Text style={styles.buttonText}>Confirm & Pay</Text>
              </View>
            </LinearGradient>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.cancelButton}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* PART 3: Bottom sheet modal — slide up from bottom, dark theme */}
      <Modal
        visible={showSheet}
        animationType="slide"
        transparent={true}
        onRequestDismiss={handleDismissSheet}
        hardwareAccelerated
      >
        {/* Backdrop tap to dismiss */}
        <TouchableOpacity
          style={styles.backdrop}
          onPress={handleDismissSheet}
          activeOpacity={0.6}
        />
        <Animated.View
          style={[
            styles.sheetWrapper,
            {
              transform: [
                { translateY: sheetAnim.interpolate({ inputRange: [0, 1], outputRange: [400, 0] }) },
              ],
            },
          ]}
        >
          <View style={styles.sheet}>
            {/* Drag handle */}
            <View style={styles.handle} />

            {/* Sheet header */}
            <Text style={styles.sheetTitle}>Pay {inrFormatted} from</Text>

            {/* Payment method row */}
            <TouchableOpacity
              style={[styles.methodSheetRow, insufficientBalance && styles.methodSheetRowDisabled]}
              activeOpacity={0.8}
            >
              <View style={styles.walletBadge}>
                <Ionicons name="wallet-outline" size={20} color={NAVY} />
              </View>
              <View style={styles.methodSheetInfo}>
                <Text style={styles.methodSheetName}>Prajwal Wallet</Text>
                <Text style={styles.methodSheetBalance}>
                  Available Balance ₹{balance.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </Text>
              </View>
              <View style={styles.checkmarkWrapper}>
                {!insufficientBalance && (
                  <View style={styles.checkmark}>
                    <Ionicons name="checkmark" size={18} color={GOLD} />
                  </View>
                )}
              </View>
            </TouchableOpacity>

            {/* Insufficient balance state */}
            {insufficientBalance && (
              <View style={styles.insufficientRow}>
                <Text style={styles.insufficientText}>Insufficient balance</Text>
                <TouchableOpacity
                  style={styles.addMoneyLink}
                  onPress={() => { handleDismissSheet(); navigation.navigate('Wallet'); }}
                >
                  <Text style={styles.addMoneyText}>+ Add Money</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Sheet Pay button */}
            <TouchableOpacity
              style={[
                styles.payButton,
                insufficientBalance && styles.payButtonDisabled,
                sheetLoading && styles.payButtonLoading,
              ]}
              onPress={insufficientBalance || sheetLoading ? undefined : handleSheetPay}
              activeOpacity={0.85}
            >
              <View style={styles.payButtonContent}>
                {sheetLoading ? (
                  <ActivityIndicator color={NAVY} size="small" />
                ) : (
                  <Text style={styles.payButtonText}>Pay {inrFormatted}</Text>
                )}
              </View>
            </TouchableOpacity>

            <View style={styles.securedWrapper}>
              <Text style={styles.securedText}>Secured by Prajwal</Text>
            </View>
          </View>
        </Animated.View>
      </Modal>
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
  /* Error state (invalid amount) */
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
  /* Merchant card — PART 4: tightened spacing */
  merchantCard: {
    backgroundColor: CARD_BG,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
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
  /* Amount section — PART 2: "You pay" fontSize 40, weight 800 */
  amountSection: {
    marginBottom: 20,
  },
  youPayRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  youPayLabel: {
    color: MUTED,
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.5,
    marginRight: 8,
  },
  foreignAmount: {
    color: '#FFFFFF',
    fontSize: 40,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  inrAmount: {
    color: MUTED,
    fontSize: 15,
    fontWeight: '500',
    marginTop: 4,
  },
  divider: {
    height: 1,
    backgroundColor: BORDER,
    marginVertical: 16,
  },
  /* Rate disclosure — PART 2: marked-up rate, info icon, tappable explainer */
  rateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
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
  explainer: {
    marginTop: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: 'rgba(255, 184, 0, 0.1)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 184, 0, 0.3)',
  },
  explainerText: {
    color: GOLD,
    fontSize: 12,
    fontWeight: '600',
  },
  rateDelayed: {
    color: MUTED,
    fontSize: 11,
    fontWeight: '500',
    marginTop: 4,
  },
  /* Fees badge — PART 4: shown only when fee is zero (derived) */
  feesBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(39, 174, 96, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(39, 174, 96, 0.4)',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginBottom: 20,
  },
  feesText: {
    color: GREEN,
    fontSize: 13,
    fontWeight: '700',
  },
  /* Payment method preview row — PART 4: stays as preview */
  methodRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: CARD_BG,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: BORDER,
    marginBottom: 24,
  },
  methodLeft: {
    flex: 1,
  },
  methodLabel: {
    color: MUTED,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 2,
  },
  methodValue: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  methodRight: {
    alignItems: 'flex-end',
  },
  balanceLabel: {
    color: MUTED,
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 2,
  },
  balanceValue: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  /* Confirm button — PART 3: opens bottom sheet */
  buttonRow: {
    marginBottom: 16,
  },
  confirmButton: {
    borderRadius: 16,
    overflow: 'hidden',
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmButtonDisabled: {
    opacity: 0.5,
  },
  buttonGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: 56,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    color: NAVY,
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  /* Skeleton shimmer — PART 2 */
  skeletonRow: {
    flexDirection: 'row',
    gap: 8,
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
  /* Bottom sheet — PART 3 */
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  sheetWrapper: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: NAVY,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 24 + 32, // extra for bottom inset
    maxHeight: '85%',
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: '#252B4C',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 16,
  },
  sheetTitle: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 20,
  },
  methodSheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: CARD_BG,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: BORDER,
    marginBottom: 16,
  },
  methodSheetRowDisabled: {
    borderColor: 'rgba(255, 255, 255, 0.1)',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
  },
  walletBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: GOLD,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  methodSheetInfo: {
    flex: 1,
  },
  methodSheetName: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 2,
  },
  methodSheetBalance: {
    color: MUTED,
    fontSize: 13,
  },
  checkmarkWrapper: {
    alignItems: 'center',
  },
  checkmark: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 184, 0, 0.2)',
    borderWidth: 1,
    borderColor: GOLD,
    alignItems: 'center',
    justifyContent: 'center',
  },
  insufficientRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  insufficientText: {
    color: '#FF4444',
    fontSize: 13,
    fontWeight: '700',
  },
  addMoneyLink: {
    paddingVertical: 4,
  },
  addMoneyText: {
    color: GOLD,
    fontSize: 13,
    fontWeight: '700',
  },
  payButton: {
    backgroundColor: GOLD,
    borderRadius: 16,
    overflow: 'hidden',
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  payButtonDisabled: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  payButtonLoading: {
    opacity: 0.85,
  },
  payButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  payButtonText: {
    color: NAVY,
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  securedWrapper: {
    alignItems: 'center',
  },
  securedText: {
    color: MUTED,
    fontSize: 12,
    fontWeight: '600',
  },
});
