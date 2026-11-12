import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, Animated, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import TransactionRow from '../components/TransactionRow';
import { toDate, formatTime, formatDateLabel } from '../src/utils/transactions';

export default function HistoryScreen() {
  const insets = useSafeAreaInsets();
  const { transactions } = useApp();
  const [activeFilter, setActiveFilter] = useState('All');
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, []);

  const now = new Date();

  // Week starts on Monday 00:00 local time — change this one constant to shift the boundary.
  const WEEK_STARTS_ON_MONDAY = true;

  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const weekStart = (() => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const day = d.getDay(); // 0 = Sunday, 1 = Monday, ...
    const daysBack = WEEK_STARTS_ON_MONDAY ? (day === 0 ? 6 : day - 1) : day;
    d.setDate(d.getDate() - daysBack);
    d.setHours(0, 0, 0, 0);
    return d;
  })();

  const filters = ['All', 'Today', 'This Week'];

  // Filter transactions based on selected filter.
  // Invalid dates appear under All but never under Today/This Week.
  const getFilteredTransactions = () => {
    if (activeFilter === 'All') return transactions;

    return transactions.filter((tx) => {
      const txDate = toDate(tx.createdAt);
      if (!txDate) return false;

      if (activeFilter === 'Today') {
        return txDate.toDateString() === todayStart.toDateString();
      }

      if (activeFilter === 'This Week') {
        return txDate >= weekStart && txDate <= now;
      }

      return true;
    });
  };

  // Group transactions by date header (Today, Yesterday, DD MMM), newest groups first.
  const getGroupedTransactions = () => {
    const filtered = getFilteredTransactions();
    const grouped = {};

    filtered.forEach((tx) => {
      const dateLabel = formatDateLabel(tx.createdAt);
      if (!grouped[dateLabel]) {
        grouped[dateLabel] = [];
      }
      grouped[dateLabel].push(tx);
    });

    return Object.keys(grouped)
      .sort((a, b) => {
        const dateA =
          a === 'Today' ? now : a === 'Yesterday' ? new Date(now - 86400000) : new Date(`1 ${a} ${now.getFullYear()}`);
        const dateB =
          b === 'Today' ? now : b === 'Yesterday' ? new Date(now - 86400000) : new Date(`1 ${b} ${now.getFullYear()}`);
        return dateB - dateA; // Newest first
      })
      .map((dateLabel) => ({
        dateLabel,
        transactions: grouped[dateLabel],
      }));
  };

  const emptyTitle =
    activeFilter === 'Today'
      ? 'No transactions today'
      : activeFilter === 'This Week'
        ? 'No transactions this week'
        : 'No transactions found';

  const emptySubtitle =
    activeFilter === 'Today'
      ? 'Your UPI payments made today will appear here.'
      : activeFilter === 'This Week'
        ? 'Your UPI payments made this week will appear here.'
        : 'Start using Prajwal to see your transactions here.';

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Transaction History</Text>
          </View>

          {/* Segmented filter control */}
          <View style={styles.filterContainer}>
            {filters.map((filter) => (
              <TouchableOpacity
                key={filter}
                style={[styles.filterPill, activeFilter === filter && styles.filterPillActive]}
                onPress={() => setActiveFilter(filter)}
              >
                <Text style={[styles.filterPillText, activeFilter === filter && styles.filterPillTextActive]}>
                  {filter}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Transaction List */}
          {getGroupedTransactions().length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>📜</Text>
              <Text style={styles.emptyTitleText}>{emptyTitle}</Text>
              <Text style={styles.emptySubtitle}>{emptySubtitle}</Text>
            </View>
          ) : (
            <>
              {getGroupedTransactions().map(({ dateLabel, transactions: txs }) => (
                <View key={dateLabel} style={styles.dateSection}>
                  <Text style={styles.dateHeader}>{dateLabel}</Text>
                  {txs.map((tx) => (
                    <TransactionRow key={tx.id} transaction={tx} />
                  ))}
                </View>
              ))}
            </>
          )}
        </ScrollView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0F2C',
  },
  content: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '700',
  },
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 20,
    gap: 8,
  },
  filterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1A2235',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#252B4C',
    flex: 1,
    alignItems: 'center',
  },
  filterPillActive: {
    backgroundColor: '#FFB800',
    borderColor: '#FFB800',
  },
  filterPillText: {
    color: '#8892A4',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
    flex: 1,
  },
  filterPillTextActive: {
    color: '#0A0F2C',
  },
  dateSection: {
    marginBottom: 24,
  },
  dateHeader: {
    color: '#8892A4',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 12,
    paddingHorizontal: 20,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 20,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
    color: '#8892A4',
  },
  emptyTitleText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
  },
  emptySubtitle: {
    color: '#8892A4',
    fontSize: 14,
    textAlign: 'center',
    maxWidth: 280,
  },
});
