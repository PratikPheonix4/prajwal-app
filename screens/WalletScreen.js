import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  TextInput,
  Modal,
  Dimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useApp } from '../context/AppContext';
import { useAuth } from '../src/context/AuthContext';
import { getLiveRates } from '../services/api';
import TransactionRow from '../components/TransactionRow';
import KeyboardScreen from '../src/components/KeyboardScreen';

const { height: screenHeight } = Dimensions.get('window');

export default function WalletScreen() {
  const {
    balance,
    transactions,
    addFunds,
    loading,
    refresh,
    getQuote,
  } = useApp();
  const { isGuest } = useAuth();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();

  // --- Form state (single source of truth) ---
  const [selectedCurrency, setSelectedCurrency] = useState('USD');
  const [amountText, setAmountText] = useState('');

  const QUICK_AMOUNTS = [1500, 3000, 5000, 10000];

  const CURRENCIES = [
    { code: 'USD', flag: '🇺🇸' },
    { code: 'GBP', flag: '🇬🇧' },
    { code: 'EUR', flag: '🇪🇺' },
    { code: 'AED', flag: '🇦🇪' },
    { code: 'SGD', flag: '🇸🇬' },
    { code: 'AUD', flag: '🇦🇺' },
  ];

  const currentAmount = parseFloat(amountText || '0');

  const isAmountValid = Number.isFinite(currentAmount) && currentAmount > 0;

  // --- Loading state for addFunds (tracked locally) ---
  const [addFundsLoading, setAddFundsLoading] = useState(false);

  // --- Rates state (GET /api/rates) ---
  const [rates, setRates] = useState(null);
  const [ratesLoading, setRatesLoading] = useState(true);

  // --- Quote state (POST /api/payment/quote) ---
  const [quote, setQuote] = useState(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteError, setQuoteError] = useState(null);
  const [quoteCurrency, setQuoteCurrency] = useState(null);
  const [quoteAmount, setQuoteAmount] = useState(null);

  const quoteStale =
    !quote ||
    quoteCurrency !== selectedCurrency ||
    quoteAmount !== currentAmount ||
    quoteError !== null;

  // --- Debounce timer ref ---
  const debounceTimer = useRef(null);
  const quoteRequestId = useRef(0);

  // --- Activity sheet state ---
  const [showActivitySheet, setShowActivitySheet] = useState(false);

  // --- Confirmation modal state ---
  const [confirmationModal, setConfirmationModal] = useState(null);

  // --- Fetch live rates on mount ---
  useEffect(() => {
    let mounted = true;
    const fetchRates = async () => {
      setRatesLoading(true);
      try {
        const data = await getLiveRates();
        if (mounted) setRates(data.rates || {});
      } catch (error) {
        console.error('Failed to fetch rates:', error);
        if (mounted) setRates({});
      } finally {
        if (mounted) setRatesLoading(false);
      }
    };
    fetchRates();
    return () => {
      mounted = false;
    };
  }, []);

  const currentRate = rates ? rates[selectedCurrency] : null;

  // Rate display: 1 {currency} = ₹x.xx INR (inverse of conversion_rates which are INR→foreign)
  const inverseRate = currentRate && currentRate.rate ? (1 / currentRate.rate).toFixed(2) : '...';

  // --- Debounced quote fetch (400ms) ---
  useEffect(() => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);

    if (!isAmountValid) {
      setQuote(null);
      setQuoteCurrency(null);
      setQuoteAmount(null);
      setQuoteError(null);
      return;
    }

    const requestId = ++quoteRequestId.current;

    debounceTimer.current = setTimeout(async () => {
      try {
        setQuoteLoading(true);
        setQuoteError(null);
        const data = await getQuote({ currency: selectedCurrency, inrAmount: currentAmount });
        // Ignore stale responses so an older quote can never overwrite a newer one.
        if (requestId !== quoteRequestId.current) return;
        setQuote(data);
        setQuoteCurrency(selectedCurrency);
        setQuoteAmount(currentAmount);
      } catch (error) {
        if (requestId !== quoteRequestId.current) return;
        console.error('Quote error:', error.status, error.message);
        setQuote(null);
        setQuoteError(error.message || 'Failed to get quote');
      } finally {
        if (requestId === quoteRequestId.current) setQuoteLoading(false);
      }
    }, 400);

    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
  }, [amountText, selectedCurrency, getQuote]);

  const foreignAmountDisplay = quote
    ? Number(quote.foreignAmountDisplay ?? 0).toFixed(2)
    : '...';

  const feeAmount = quote
    ? Number(quote.breakdown?.feeAmountInr ?? 0).toFixed(2)
    : '...';

  const midMarketRate = quote
    ? Number(quote.breakdown?.midMarketRate ?? 0).toFixed(6)
    : '...';

  // --- Amount formatting helper ---
  const formatMoney = (value) => Number(value ?? 0).toFixed(2);

  const handleAmountChange = (text) => {
    // Digits only, strip leading zeros, cap at 7 digits.
    const digits = text.replace(/\D/g, '');
    let cleaned = digits.replace(/^0+/, '');
    if (cleaned.length > 7) cleaned = cleaned.slice(0, 7);
    setAmountText(cleaned);
  };

  // --- Quick-pick press ---
  const handleQuickAmount = (amount) => {
    setAmountText(String(amount));
  };

  // --- Add Money handler ---
  const handleAddMoney = async () => {
    // Guests (and any user without completed KYC) must verify their passport
    // before they can add money to the wallet.
    if (isGuest) {
      Alert.alert(
        'Verify your passport first',
        'To add money, please complete passport KYC verification.'
      );
      navigation.navigate('PassportScan');
      return;
    }

    if (!isAmountValid) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }

    setConfirmationModal(null);

    try {
      setAddFundsLoading(true);
      const result = await addFunds({
        amount: currentAmount,
        currency: selectedCurrency,
        expectedForeignAmountMinor: quote?.foreignAmountMinor,
      });

      if (result && result.needsConfirmation) {
        setConfirmationModal({
          orderData: result.orderData,
          quotedAmount: result.quotedAmount,
          actualAmount: result.actualAmount,
          currency: selectedCurrency,
          inrAmount: currentAmount,
        });
        return;
      }

      // Normal success path — addFunds already called refresh().
      Alert.alert(
        'Money Added',
        `₹${Number(result?.creditedInr ?? 0).toLocaleString('en-IN', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })} credited to your wallet`
      );

      setAmountText('');
    } catch (error) {
      console.error('Add money failed:', error.status, error.message);
      if (error.code === 'PAYMENT_CANCELLED') {
        Alert.alert('Cancelled', 'Top-up was cancelled.');
      } else {
        Alert.alert(
          'Top-up Failed',
          error.message || 'Something went wrong. Please try again.'
        );
      }
    } finally {
      setAddFundsLoading(false);
    }
  };

  const handleConfirmAddMoney = async () => {
    if (!confirmationModal) return;
    setConfirmationModal(null);
    try {
      setAddFundsLoading(true);
      // Retry without expectedForeignAmountMinor so Razorpay opens directly.
      const result = await addFunds({
        amount: confirmationModal.inrAmount,
        currency: confirmationModal.currency,
      });
      Alert.alert(
        'Money Added',
        `₹${Number(result?.creditedInr ?? 0).toLocaleString('en-IN', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })} credited to your wallet`
      );
      setAmountText('');
    } catch (error) {
      console.error('Add money (confirmed) failed:', error.status, error.message);
      Alert.alert(
        'Top-up Failed',
        error.message || 'Something went wrong. Please try again.'
      );
    } finally {
      setAddFundsLoading(false);
    }
  };

  const handleCancelAddMoney = () => {
    setConfirmationModal(null);
  };

  // --- Toggle activity sheet ---
  const toggleActivitySheet = () => setShowActivitySheet((prev) => !prev);

  return (
    <>
      <KeyboardScreen
        style={{ flex: 1, backgroundColor: '#0A0F2C', paddingTop: insets.top }}
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        {/* Wallet Card */}
        <View style={styles.walletCard}>
          <Text style={styles.brandLabel}>PRAJWAL WALLET</Text>
          <Text style={styles.walletLabel}>Available Balance</Text>
          <Text style={styles.walletBalance}>
            ₹{Number(balance ?? 0).toLocaleString('en-IN', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </Text>
        </View>

        {/* Currency Selector */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Pay in</Text>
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

        {/* Rates Section (informational, indicative) */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Exchange Rates</Text>
          {ratesLoading ? (
            <View style={styles.ratesSkeleton}>
              <ActivityIndicator color="#FFB800" size="small" />
            </View>
          ) : (
            <>
              <View style={styles.rateMainRow}>
                <Text style={styles.rateMainLabel}>
                  1 {selectedCurrency} = ₹{inverseRate} INR
                </Text>
                <Text style={styles.rateMainValue}>
                  indicative • {currentRate ? currentRate.rate.toFixed(6) : '…'} {selectedCurrency}/INR
                </Text>
              </View>
              <Text style={styles.ratesSubtitle}>Other rates (indicative):</Text>
              <View style={styles.ratesRow}>
                {Object.entries(rates ?? {}).map(([code, rateData]) => (
                  <View key={code} style={styles.ratePill}>
                    <Text style={styles.ratePillCode}>{code}</Text>
                    <Text style={styles.ratePillValue}>
                      ₹{Number(rateData?.rate ?? 0).toFixed(6)}
                    </Text>
                  </View>
                ))}
              </View>
            </>
          )}
        </View>

        {/* Amount Section — custom input first */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Amount to add (INR)</Text>
          <View style={styles.inputContainer}>
            <TextInput
              style={styles.amountInput}
              placeholder="₹ Enter amount"
              keyboardType="numeric"
              value={amountText}
              onChangeText={handleAmountChange}
            />
          </View>
        </View>

        {/* Quick amounts (optional) — compact muted chips below the input */}
        <View style={styles.section}>
          <Text style={styles.quickLabel}>Quick amounts (optional)</Text>
          <View style={styles.quickRow}>
            {QUICK_AMOUNTS.map((amount) => (
              <TouchableOpacity
                key={amount}
                style={[
                  styles.quickPill,
                  amountText === String(amount) && styles.quickPillSelected,
                ]}
                onPress={() => handleQuickAmount(amount)}
              >
                <Text style={[styles.quickText, amountText === String(amount) && styles.quickTextSelected]}>
                  ₹{amount}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Live Preview Card */}
        <View style={styles.section}>
          <View style={styles.previewCard}>
            <Text style={styles.previewTitle}>Live Preview</Text>

            {quoteLoading && !quote ? (
              <View style={styles.previewLoading}>
                <ActivityIndicator color="#FFB800" size="small" />
                <Text style={styles.previewLoadingText}>Computing quote…</Text>
              </View>
            ) : quoteError && !quote ? (
              <View style={styles.previewError}>
                <Text style={styles.previewErrorText}>
                  Unable to compute quote: {quoteError}
                </Text>
              </View>
            ) : !quote || !isAmountValid ? (
              <View style={styles.previewEmpty}>
                <Text style={styles.previewEmptyText}>
                  Enter an amount to see the exact charge
                </Text>
              </View>
            ) : (
              <>
                {quoteLoading && (
                  <View style={styles.previewLoadingStrip}>
                    <ActivityIndicator color="#FFB800" size="small" />
                    <Text style={styles.previewLoadingText}>Updating quote…</Text>
                  </View>
                )}
                <View style={styles.previewRow}>
                  <Text style={styles.previewLabel}>You pay</Text>
                  <Text style={styles.previewAmount}>
                    {selectedCurrency} {foreignAmountDisplay}
                  </Text>
                </View>
                <View style={styles.previewRow}>
                  <Text style={styles.previewLabel}>They receive</Text>
                  <Text style={styles.previewAmount}>
                    ₹{formatMoney(currentAmount)} INR
                  </Text>
                </View>
                <View style={styles.previewDivider} />
                <View style={styles.previewRow}>
                  <Text style={styles.previewLabel}>Exchange rate</Text>
                  <Text style={styles.previewValue}>
                    1 {selectedCurrency} = ₹{inverseRate} INR
                  </Text>
                </View>
                <View style={styles.previewRow}>
                  <Text style={styles.previewLabel}>PRAJWAL fee (1.7%)</Text>
                  <Text style={styles.previewValue}>₹{feeAmount}</Text>
                </View>
                <View style={styles.previewRow}>
                  <Text style={styles.previewLabel}>Mid-market rate</Text>
                  <Text style={styles.previewValue}>{midMarketRate}</Text>
                </View>
                <Text style={styles.previewNote}>
                  This is the exact amount Razorpay will charge.
                </Text>
                <Text style={styles.previewMin}>
                  Minimum top-up: ₹{formatMoney(quote?.minimumAmount ?? 0)}
                </Text>
              </>
            )}
          </View>
        </View>

        {/* Add Money Button */}
        <TouchableOpacity
          style={[
            styles.addButton,
            !isAmountValid ||
              currentAmount < (quote?.minimumAmount ?? 0) ||
              quoteStale ||
              quoteLoading ||
              addFundsLoading
              ? styles.addButtonDisabled
              : null,
          ]}
          onPress={handleAddMoney}
          disabled={
            !isAmountValid ||
            currentAmount < (quote?.minimumAmount ?? 0) ||
            quoteStale ||
            quoteLoading ||
            addFundsLoading
          }
        >
          {addFundsLoading ? (
            <ActivityIndicator size="small" color="#0A0F2C" />
          ) : (
            <Text style={styles.addButtonText}>ADD MONEY</Text>
          )}
        </TouchableOpacity>
      </KeyboardScreen>

      {/* Fixed activity-sheet trigger (bottom right) */}
      <View style={[styles.fabContainer, { bottom: 24 + insets.bottom }]}>
        <TouchableOpacity
          style={styles.activityFab}
          onPress={toggleActivitySheet}
        >
          <Text style={styles.activityFabIcon}>📜</Text>
        </TouchableOpacity>
      </View>

      {/* Activity Sheet Modal */}
      <Modal
        transparent
        visible={showActivitySheet}
        onRequestClose={() => setShowActivitySheet(false)}
      >
        <View style={styles.modalOverlay} onPress={() => setShowActivitySheet(false)}>
          <View style={styles.modalSheet} onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Wallet Activity</Text>
              <TouchableOpacity
                style={styles.modalClose}
                onPress={() => setShowActivitySheet(false)}
              >
                <Text style={styles.modalCloseText}>✕</Text>
              </TouchableOpacity>
            </View>
            {transactions.length === 0 ? (
              <View style={styles.modalEmpty}>
                <Text style={styles.modalEmptyText}>No transactions yet</Text>
              </View>
            ) : (
              <View style={styles.modalList}>
                {transactions.slice(0, 20).map((tx) => (
                  <TransactionRow key={tx.id} transaction={tx} />
                ))}
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* Quote Mismatch Confirmation Modal */}
      <Modal
        transparent
        visible={!!confirmationModal}
        onRequestClose={handleCancelAddMoney}
      >
        <View style={styles.modalOverlay} onPress={handleCancelAddMoney}>
          <View style={styles.modalSheet} onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Confirm Amount</Text>
            </View>
            <View style={styles.modalBody}>
              <Text style={styles.modalNote}>
                The amount Razorpay will charge has changed slightly.
              </Text>
              <View style={styles.modalCompareRow}>
                <Text style={styles.modalCompareLabel}>Quoted</Text>
                <Text style={styles.modalCompareValue}>
                  {selectedCurrency} {Number(confirmationModal?.quotedAmount ?? 0).toFixed(2)}
                </Text>
              </View>
              <View style={styles.modalCompareRow}>
                <Text style={styles.modalCompareLabel}>Actual</Text>
                <Text style={styles.modalCompareValue}>
                  {selectedCurrency} {Number(confirmationModal?.actualAmount ?? 0).toFixed(2)}
                </Text>
              </View>
              <Text style={styles.modalNoteSmall}>
                Tap confirm to proceed with the actual amount.
              </Text>
            </View>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={handleCancelAddMoney}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalConfirmBtn}
                onPress={handleConfirmAddMoney}
              >
                <Text style={styles.modalConfirmText}>Confirm</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  walletCard: {
    backgroundColor: '#111827',
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: '#FFB800',
    margin: 20,
    alignItems: 'center',
  },
  brandLabel: {
    color: '#FFB800',
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 3,
    opacity: 0.7,
    marginBottom: 4,
  },
  walletLabel: {
    color: '#8892A4',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  walletBalance: {
    color: '#FFFFFF',
    fontSize: 36,
    fontWeight: '800',
    marginBottom: 4,
  },
  section: {
    marginHorizontal: 20,
    marginBottom: 20,
  },
  sectionTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 16,
  },
  currencyRow: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 4,
  },
  currencyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E2A45',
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
  ratesSkeleton: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  rateMainRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  rateMainLabel: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  rateMainValue: {
    color: '#8892A4',
    fontSize: 12,
  },
  ratesSubtitle: {
    color: '#8892A4',
    fontSize: 13,
    marginBottom: 8,
  },
  ratesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  ratePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E2A45',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#252B4C',
  },
  ratePillCode: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
    marginRight: 6,
  },
  ratePillValue: {
    color: '#8892A4',
    fontSize: 12,
  },
  inputContainer: {
    backgroundColor: '#1E2A45',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  amountInput: {
    color: '#FFFFFF',
    fontSize: 18,
    paddingVertical: 12,
  },
  quickLabel: {
    color: '#8892A4',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
  },
  quickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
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
  previewCard: {
    backgroundColor: '#111827',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#FFB80030',
  },
  previewTitle: {
    color: '#FFB800',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 12,
  },
  previewLoading: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  previewLoadingText: {
    color: '#8892A4',
    fontSize: 14,
    marginTop: 8,
  },
  previewLoadingStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 10,
    paddingVertical: 8,
    backgroundColor: '#1E2A45',
    borderRadius: 8,
  },
  previewError: {
    paddingVertical: 24,
    alignItems: 'center',
  },
  previewErrorText: {
    color: '#FF6B6B',
    fontSize: 14,
    textAlign: 'center',
  },
  previewEmpty: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  previewEmptyText: {
    color: '#8892A4',
    fontSize: 14,
  },
  previewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  previewLabel: {
    color: '#8892A4',
    fontSize: 13,
  },
  previewAmount: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  previewValue: {
    color: '#FFFFFF',
    fontSize: 13,
  },
  previewDivider: {
    height: 1,
    backgroundColor: '#1E2A45',
    marginVertical: 10,
  },
  previewNote: {
    color: '#8892A4',
    fontSize: 12,
    marginTop: 12,
  },
  previewMin: {
    color: '#8892A4',
    fontSize: 12,
    marginTop: 4,
  },
  addButton: {
    backgroundColor: '#FFB800',
    borderRadius: 16,
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 20,
  },
  addButtonDisabled: {
    backgroundColor: '#FFB80040',
    borderColor: '#FFB800',
  },
  addButtonText: {
    color: '#0A0F2C',
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 2,
  },
  fabContainer: {
    position: 'absolute',
    right: 20,
  },
  activityFab: {
    backgroundColor: '#FFB800',
    borderRadius: 26,
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  activityFabIcon: {
    fontSize: 24,
    color: '#0A0F2C',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#111827',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: screenHeight * 0.6,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  modalClose: {
    padding: 4,
  },
  modalCloseText: {
    color: '#FFB800',
    fontSize: 22,
  },
  modalEmpty: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  modalEmptyText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  modalList: {
    maxHeight: screenHeight * 0.45,
  },
  modalBody: {
    paddingVertical: 12,
  },
  modalNote: {
    color: '#FFFFFF',
    fontSize: 15,
    marginBottom: 16,
  },
  modalCompareRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  modalCompareLabel: {
    color: '#8892A4',
    fontSize: 14,
  },
  modalCompareValue: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  modalNoteSmall: {
    color: '#8892A4',
    fontSize: 12,
    marginTop: 8,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 20,
  },
  modalCancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginRight: 12,
  },
  modalCancelText: {
    color: '#8892A4',
    fontSize: 14,
  },
  modalConfirmBtn: {
    backgroundColor: '#FFB800',
    borderRadius: 8,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  modalConfirmText: {
    color: '#0A0F2C',
    fontSize: 14,
    fontWeight: '800',
  },
});
