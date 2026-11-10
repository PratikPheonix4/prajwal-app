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

  const filters = ['All', 'Today', 'This Week'];

  // Filter transactions based on selected filter
  const getFilteredTransactions = () => {
    if (activeFilter === 'All') return transactions;

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6); // Last 7 days including today

    return transactions.filter(tx => {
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

  // Group transactions by date
  const getGroupedTransactions = () => {
    const filtered = getFilteredTransactions();
    const grouped = {};

    filtered.forEach(tx => {
      const dateLabel = formatDateLabel(tx.createdAt);
      if (!grouped[dateLabel]) {
        grouped[dateLabel] = [];
      }
      grouped[dateLabel].push(tx);
    });

    // Sort groups by date (newest first)
    return Object.keys(grouped).sort((a, b) => {
      // Convert "Today"/"Yesterday"/"DD MMM" to comparable dates
      const dateA = a === 'Today' ? new Date() :
                   a === 'Yesterday' ? new Date(Date.now() - 86400000) :
                   new Date(`1 ${a} ${new Date().getFullYear()}`);
      const dateB = b === 'Today' ? new Date() :
                   b === 'Yesterday' ? new Date(Date.now() - 86400000) :
                   new Date(`1 ${b} ${new Date().getFullYear()}`);
      return dateB - dateA; // Newest first
    }).map(dateLabel => ({
      dateLabel,
      transactions: grouped[dateLabel]
    }));
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Transaction History</Text>
          </View>

          {/* Filter Pills */}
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
    <Text style={styles.emptyTitle}>No transactions found</Text>
    <Text style={styles.emptySubtitle}>
      Start using Prajwal to see your transactions here
    </Text>
  </View>
            ) : (
              <>
                {getGroupedTransactions().map(({ dateLabel, transactions: txs }) => (
                  <View key={dateLabel} style={styles.dateSection}>
                    <Text style={styles.dateHeader}>{dateLabel}</Text>
                    {txs.map(tx => (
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
  },
  transactionList: {
    paddingHorizontal: 20,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    color: '#8892A4',
    fontSize: 16,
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
  emptyTitle: {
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
