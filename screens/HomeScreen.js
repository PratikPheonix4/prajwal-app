import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Animated, Easing
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../src/context/AuthContext';
import { useApp } from '../context/AppContext';
import { getStats, getLiveRates } from '../services/api';
import TransactionRow from '../components/TransactionRow';
import StatsCard from '../components/StatsCard';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';

export default function HomeScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const app = useApp();
  const balance = Number(app?.balance) || 0;
  const transactions = app?.transactions || [];

  /* Animations (unchanged) */
  const glowAnim = useRef(new Animated.Value(0)).current;
  const livePulse = useRef(new Animated.Value(1)).current;
  const brandGlow = useRef(new Animated.Value(0.5)).current;
  const fadeIn = useRef(new Animated.Value(0)).current;

  const firstName =
    user?.displayName?.split(' ')[0] ||
    user?.email?.split('@')[0] ||
    'Traveller';

  /* Screen fade in */
  useEffect(() => {
    Animated.timing(fadeIn, {
      toValue: 1,
      duration: 400,
      useNativeDriver: true,
    }).start();
  }, []);

  /* Wallet card glow (shadowOpacity needs the JS driver) */
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, {
          toValue: 1,
          duration: 2000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: false,
        }),
        Animated.timing(glowAnim, {
          toValue: 0,
          duration: 2000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: false,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []);

  /* LIVE badge pulse */
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(livePulse, {
          toValue: 1.08,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(livePulse, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []);

  /* PRAJWAL brand label glow */
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(brandGlow, {
          toValue: 1,
          duration: 3000,
          useNativeDriver: true,
        }),
        Animated.timing(brandGlow, {
          toValue: 0.5,
          duration: 3000,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []);

  const usdBalance = (balance / 95).toFixed(2);

  /* Stats state — lastGoodStats never regresses on a transient error or 429. */
  const [stats, setStats] = useState(null);
  const [lastGoodStats, setLastGoodStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [homeAmount, setHomeAmount] = useState(null); // spentInr converted to homeCurrency

  /* Primitives extracted from stats so dependency arrays never hold objects. */
  const [homeCurrency, setHomeCurrency] = useState(null);
  const [spentInr, setSpentInr] = useState(0);

  const formatInr = (amount) =>
    '₹' + Number(amount ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const formatInrCompact = (amount) => {
    const n = Number(amount ?? 0);
    if (!Number.isFinite(n)) return null;
    if (n >= 100000) return `₹${(n / 100000).toFixed(2)} L`;
    return formatInr(n);
  };

  const CURRENCY_SYMBOLS = { USD: '$', GBP: '£', EUR: '€', AED: 'د.إ', SGD: 'SGD ', AUD: '$' };

  /* Fetch guard: in-flight + minimum 10-second gap between fetches. */
  const fetchGuard = useRef({ inFlight: false, lastFetchTime: 0 });
  const MIN_FETCH_GAP_MS = 10000;

  const canFetch = useCallback(() => {
    const now = Date.now();
    const g = fetchGuard.current;
    return !g.inFlight && now - g.lastFetchTime >= MIN_FETCH_GAP_MS;
  }, []);

  const fetchStats = useCallback(async () => {
    if (!canFetch()) return;
    const g = fetchGuard.current;
    g.inFlight = true;
    g.lastFetchTime = Date.now();
    setStatsLoading(true);
    try {
      const res = await getStats();
      if (res.success && res.stats) {
        setStats(res.stats);
        setLastGoodStats(res.stats);
        setHomeCurrency(res.stats.homeCurrency || null);
        setSpentInr(Number(res.stats.spentInr) || 0);
      }
      // 429 / other errors: keep last good values, no error banner, no retry.
    } catch (error) {
      console.error('Error fetching stats:', error.message);
    } finally {
      g.inFlight = false;
      setStatsLoading(false);
    }
  }, [canFetch]);

  // Refetch once per screen focus (covers return after a payment/top-up completes).
  useFocusEffect(
    useCallback(() => {
      fetchStats();
    }, [fetchStats])
  );

  // Refetch once when the wallet balance changes (payment/top-up completed elsewhere).
  useEffect(() => {
    fetchStats();
  }, [balance, fetchStats]);

  // Convert spentInr to homeCurrency using /api/rates (depends on primitives only).
  useEffect(() => {
    if (!homeCurrency || !spentInr) {
      setHomeAmount(null);
      return;
    }
    (async () => {
      try {
        const ratesData = await getLiveRates();
        const conversionRates = ratesData.conversion_rates || ratesData.rates || {};
        const rate = conversionRates[homeCurrency]?.rate;
        setHomeAmount(rate != null ? Number(spentInr) * Number(rate) : null);
      } catch (error) {
        console.error('Error converting spent to home currency:', error);
        setHomeAmount(null);
      }
    })();
  }, [homeCurrency, spentInr]);

  const current = stats || lastGoodStats;
  const isLoading = statsLoading && !current;

  // runway days: balance / average daily spend. Null when there's no spending
  // history (fewer than 2 payments or no daily spend), never NaN or Infinity.
  let runwayDays = null;
  if (current && current.totalPayments >= 2 && current.avgDailySpendInr > 0) {
    runwayDays = Math.floor(balance / current.avgDailySpendInr);
    if (!Number.isFinite(runwayDays) || runwayDays < 0) runwayDays = null;
    else runwayDays = Math.min(runwayDays, 99);
  }

  // spentAlt: foreign-currency approximation (e.g. "≈ SGD 856.40") if available.
  let spentAlt = null;
  if (current && current.homeCurrency && homeAmount != null) {
    spentAlt = `≈ ${CURRENCY_SYMBOLS[current.homeCurrency] || current.homeCurrency + ' '}${Number(homeAmount).toFixed(2)}`;
  }

  return (
    <Animated.View style={{ flex: 1, opacity: fadeIn }}>
      <View style={[styles.container, { paddingTop: insets.top }]}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Hello, {firstName} 👋</Text>
          </View>
          <View style={styles.headerRight}>
            <Animated.View
              style={[styles.liveBadge, { transform: [{ scale: livePulse }] }]}
            >
              <Text style={styles.liveBadgeText}>LIVE</Text>
            </Animated.View>
            <TouchableOpacity style={styles.bellButton}>
              <Text style={styles.bellIcon}>🔔</Text>
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView
          style={styles.content}
          showsVerticalScrollIndicator={false}
        >
          {/* Wallet Card */}
          <Animated.View
            style={[
              styles.walletCard,
              {
                shadowColor: '#FFB800',
                shadowOpacity: glowAnim,
                shadowRadius: 20,
                shadowOffset: { width: 0, height: 0 },
                elevation: 12,
              },
            ]}
          >
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={() => navigation.navigate('Wallet')}
              style={styles.walletCardInner}
            >
              <Animated.Text style={[styles.walletBrand, { opacity: brandGlow }]}>
                PRAJWAL
              </Animated.Text>
              <Text style={styles.walletLabel}>Available Balance</Text>
              <Text style={styles.walletBalance}>
                ₹{balance.toLocaleString('en-IN', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </Text>
              <Text style={styles.walletUsd}>≈ ${usdBalance} USD</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => navigation.navigate('Wallet')}
              style={styles.addChip}
            >
              <Text style={styles.addChipText}>+ ADD</Text>
            </TouchableOpacity>
          </Animated.View>

          {/* Stats Card (single source of truth from /api/payment/stats) */}
          <StatsCard
            columns={[
              {
                key: 'payments',
                label: 'Payments',
                value: current ? String(current.totalPayments) : null,
                caption: 'successful',
                loading: isLoading,
              },
              {
                key: 'spent',
                label: 'Spent',
                value: current ? formatInrCompact(current.spentInr) : null,
                caption: spentAlt || 'total',
                loading: isLoading,
              },
              {
                key: 'runway',
                label: 'Runway',
                value: runwayDays != null ? `${runwayDays} days` : null,
                caption: 'at your current pace',
                valueFontSize: 17,
                loading: isLoading,
              },
            ]}
          />

          {/* Recent Payments */}
          <Text style={styles.sectionTitle}>Recent Payments</Text>

          {transactions.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>🧾</Text>
              <Text style={styles.emptyTitle}>No payments yet</Text>
            </View>
          ) : (
            <View style={styles.transactionList}>
              {transactions.slice(0, 3).map((tx) => (
                <TransactionRow key={tx.id} transaction={tx} />
              ))}
            </View>
          )}

          <View style={{ height: 100 }} />
        </ScrollView>

        {/* Scan To Pay Button */}
        <View style={[styles.scanButtonContainer, { paddingBottom: insets.bottom + 16 }]}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => navigation.navigate('Scanner')}
          >
            <LinearGradient
              colors={['#FFC933', '#D4AF37']}
              style={styles.scanButtonPill}
            >
              <View style={styles.scanButtonRow}>
                <Ionicons name="scan-outline" size={18} color="#0A1630" />
                <Text style={styles.scanButtonText}>Scan to Pay</Text>
              </View>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0F2C',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  greeting: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  liveBadge: {
    backgroundColor: '#27AE60',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  liveBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  bellButton: {
    padding: 4,
  },
  bellIcon: {
    fontSize: 20,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  walletCard: {
    backgroundColor: '#111827',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#FFB800',
    marginBottom: 16,
  },
  walletCardInner: {
    padding: 24,
    alignItems: 'center',
  },
  walletBrand: {
    color: '#FFB800',
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 3,
    marginBottom: 12,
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
  walletUsd: {
    color: '#FFB800',
    fontSize: 16,
    fontWeight: '500',
  },
  addChip: {
    position: 'absolute',
    top: 14,
    right: 14,
    backgroundColor: '#FFB800',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  addChipText: {
    color: '#0A0F2C',
    fontWeight: '700',
    fontSize: 12,
  },
  sectionTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 16,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  transactionList: {
    backgroundColor: '#111827',
    borderRadius: 16,
    overflow: 'hidden',
  },
  transactionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1E2A45',
  },
  transactionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  transactionTypeIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#1E2A45',
    alignItems: 'center',
    justifyContent: 'center',
  },
  transactionTypeIconText: {
    fontSize: 18,
  },
  transactionAmount: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  transactionDescription: {
    color: '#8892A4',
    fontSize: 13,
    marginTop: 2,
  },
  transactionTime: {
    color: '#8892A4',
    fontSize: 12,
  },
  scanButtonContainer: {
    alignItems: 'center',
    marginTop: 28,
    marginBottom: 12,
    backgroundColor: 'transparent',
  },
  scanButtonPill: {
    alignSelf: 'center',
    paddingHorizontal: 32,
    height: 52,
    borderRadius: 26,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#D4AF37',
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  scanButtonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  scanButtonText: {
    color: '#0A1630',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});
