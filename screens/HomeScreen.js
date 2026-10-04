import React, { useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Animated, Easing
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../src/context/AuthContext';
import { useApp } from '../context/AppContext';

/* Works for Firestore Timestamps and ISO strings */
const toDate = (t) => {
  if (!t) return null;
  if (typeof t.seconds === 'number') return new Date(t.seconds * 1000);
  const d = new Date(t);
  return isNaN(d.getTime()) ? null : d;
};

export default function HomeScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const app = useApp();
  const balance = Number(app?.balance) || 0;
  const transactions = app?.transactions || [];

  /* Animations */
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

  /* Stats come from payments only (top-ups are not spending) */
  const payments = transactions.filter((tx) => tx.type !== 'topup');
  const totalSpent = payments.reduce((sum, tx) => sum + (Number(tx.inrAmount) || 0), 0);
  const totalSaved = (totalSpent * 0.017).toFixed(0);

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

          {/* Stats Row */}
          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{payments.length}</Text>
              <Text style={styles.statLabel}>Payments</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>₹{totalSpent.toFixed(0)}</Text>
              <Text style={styles.statLabel}>Spent</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>₹{totalSaved}</Text>
              <Text style={styles.statLabel}>Saved</Text>
            </View>
          </View>

          {/* Recent Payments */}
          <Text style={styles.sectionTitle}>Recent Payments</Text>

          {transactions.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>🧾</Text>
              <Text style={styles.emptyTitle}>No payments yet</Text>
            </View>
          ) : (
            <View style={styles.transactionList}>
              {transactions.slice(0, 3).map((tx) => {
                const isTopup = tx.type === 'topup';
                const when = toDate(tx.createdAt);
                return (
                  <View key={tx.id} style={styles.transactionRow}>
                    <View style={styles.transactionLeft}>
                      <View style={styles.transactionTypeIcon}>
                        <Text style={styles.transactionTypeIconText}>
                          {isTopup ? '💰' : '💳'}
                        </Text>
                      </View>
                      <View>
                        <Text style={styles.transactionAmount}>
                          {isTopup ? '+' : '-'}₹{tx.inrAmount}
                        </Text>
                        <Text style={styles.transactionDescription}>
                          {isTopup ? 'Wallet Top-up' : tx.merchantName || 'Payment'}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.transactionTime}>
                      {when
                        ? when.toLocaleTimeString('en-IN', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : 'Just now'}
                    </Text>
                  </View>
                );
              })}
            </View>
          )}

          <View style={{ height: 100 }} />
        </ScrollView>

        {/* Scan To Pay Button */}
        <View
          style={[
            styles.scanButtonContainer,
            { paddingBottom: insets.bottom + 16 },
          ]}
        >
          <TouchableOpacity
            style={styles.scanButton}
            onPress={() => navigation.navigate('Scanner')}
          >
            <Text style={styles.scanButtonText}>SCAN TO PAY</Text>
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
    marginBottom: 20,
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
  statsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#111827',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1E2A45',
  },
  statValue: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  statLabel: {
    color: '#8892A4',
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
    paddingHorizontal: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#1E2A45',
  },
  scanButton: {
    backgroundColor: '#FFB800',
    borderRadius: 16,
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanButtonText: {
    color: '#0A0F2C',
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 2,
  },
});
