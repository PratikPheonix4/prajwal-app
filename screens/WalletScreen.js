import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Alert, ActivityIndicator, TextInput
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';

export default function WalletScreen() {
  const { balance, transactions, addFunds, loading } = useApp();
  const insets = useSafeAreaInsets();

  const [selectedAmount, setSelectedAmount] = useState(null);
  const [customAmount, setCustomAmount] = useState('');

  const QUICK_AMOUNTS = [500, 1000, 2000, 5000];

  const finalAmount = customAmount
    ? parseFloat(customAmount)
    : selectedAmount;

  const handleAddMoney = async () => {
    const amount = finalAmount;
    if (!amount || amount <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }
    await addFunds(amount);
    setSelectedAmount(null);
    setCustomAmount('');
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#0A0F2C', paddingTop: insets.top }}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 20 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Wallet Card */}
        <View style={styles.walletCard}>
          <Text style={styles.brandLabel}>PRAJWAL WALLET</Text>
          <Text style={styles.walletLabel}>Available Balance</Text>
          <Text style={styles.walletBalance}>₹{balance.toLocaleString('en-IN', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}</Text>
          <Text style={styles.walletUsd}>≈ ${(balance / 95 || 0).toFixed(2)} USD</Text>
        </View>

        {/* Add Money Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Add Money</Text>
          <View style={styles.amountRow}>
            {QUICK_AMOUNTS.map((amount) => (
              <TouchableOpacity
                key={amount}
                style={[
                  styles.amountPill,
                  selectedAmount === amount ? styles.amountPillSelected : null
                ]}
                onPress={() => {
                  setSelectedAmount(amount);
                  setCustomAmount('');
                }}
              >
                <Text style={styles.amountText}>₹{amount}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Or enter custom amount</Text>
            <TextInput
              style={styles.amountInput}
              placeholder="₹ Enter amount"
              keyboardType="decimal-pad"
              value={customAmount}
              onChangeText={setCustomAmount}
            />
          </View>
        </View>

        {/* Add Money Button */}
        <TouchableOpacity
          style={styles.addButton}
          onPress={handleAddMoney}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator size="small" color="#0A0F2C" />
          ) : (
            <Text style={styles.addButtonText}>ADD MONEY</Text>
          )}
        </TouchableOpacity>

        {/* Transaction History Section */}
        <View style={[styles.section, { marginTop: 24 }]}>
          <Text style={styles.sectionTitle}>Wallet Activity</Text>
          {transactions.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>💳</Text>
              <Text style={styles.emptyTitle}>No transactions yet</Text>
            </View>
          ) : (
            <View style={styles.transactionList}>
              {transactions.map((tx) => (
                <View key={tx.id} style={styles.transactionRow}>
                  <View style={styles.transactionLeft}>
                    <View style={styles.transactionTypeIcon}>
                      {tx.type === 'topup' ? (
                        <Text style={styles.transactionTypeIconText}>💰</Text>
                      ) : (
                        <Text style={styles.transactionTypeIconText}>💳</Text>
                      )}
                    </View>
                    <View>
                      <Text style={styles.transactionAmount}>{tx.type === 'topup' ? '+' : '-'}{tx.inrAmount}</Text>
                      <Text style={styles.transactionDescription}>
                        {tx.type === 'topup' ? 'Wallet Top-up' : tx.merchantName || 'Payment'}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.transactionRight}>
                    <Text style={styles.transactionTime}>
                      {tx.createdAt
                        ? new Date(tx.createdAt.seconds * 1000 + tx.createdAt.nanoseconds / 1000000).toLocaleTimeString('en-IN', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : 'Just now'}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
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
  walletUsd: {
    color: '#FFB800',
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 12,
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
  amountRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 16,
  },
  amountPill: {
    backgroundColor: '#1E2A45',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#FFB80030',
  },
  amountPillSelected: {
    borderColor: '#FFB800',
    backgroundColor: '#FFB80020',
  },
  amountText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  inputContainer: {
    backgroundColor: '#1E2A45',
    borderRadius: 16,
    padding: 16,
  },
  inputLabel: {
    color: '#8892A4',
    fontSize: 14,
    marginBottom: 8,
  },
  amountInput: {
    color: '#FFFFFF',
    fontSize: 18,
    paddingVertical: 8,
  },
  addButton: {
    backgroundColor: '#FFB800',
    borderRadius: 16,
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 20,
  },
  addButtonText: {
    color: '#0A0F2C',
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 2,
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
});