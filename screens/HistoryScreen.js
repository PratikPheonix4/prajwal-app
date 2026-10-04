import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, Animated } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FilterPill, TransactionItem } from '../components/UI';
import { useApp } from '../context/AppContext';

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

  const getFilteredTransactions = () => {
    if (activeFilter === 'All') return transactions;
    if (activeFilter === 'Today') {
      return transactions.filter(tx => tx.time.includes('Just now') || tx.time.includes('min ago'));
    }
    if (activeFilter === 'This Week') {
      return transactions.filter(tx =>
        tx.time.includes('Just now') ||
        tx.time.includes('min ago') ||
        tx.time.includes('hr ago') ||
        tx.time.includes('Today') ||
        tx.time.includes('Yesterday')
      );
    }
    return transactions;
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
              <FilterPill
                key={filter}
                label={filter}
                active={activeFilter === filter}
                onPress={() => setActiveFilter(filter)}
              />
            ))}
          </View>

          {/* Transaction List */}
          <View style={styles.transactionList}>
            {getFilteredTransactions().map((tx) => (
              <TransactionItem
                key={tx.id}
                icon={tx.emoji}
                merchant={tx.merchant}
                amount={`₹${tx.amount}`}
                foreignAmount={tx.foreignAmount}
                time={tx.time}
                status={tx.status}
              />
            ))}
          </View>

          {/* Empty state */}
          {getFilteredTransactions().length === 0 && (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>No transactions found</Text>
            </View>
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
});
