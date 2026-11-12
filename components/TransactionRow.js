// components/TransactionRow.js
import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { toDate, formatTime, formatDateLabel } from '../src/utils/transactions';

const TransactionRow = ({ transaction }) => {
  const { type, inrAmount, merchantName, status, createdAt } = transaction;

  // Determine if it's a topup or payment
  const isTopup = type === 'topup' || type === 'wallet_topup';
  const amountPrefix = isTopup ? '+₹' : '-₹';
  const amountColor = isTopup ? '#27AE60' : 'white';
  const icon = isTopup ? '💰' : '💳';
  const description = isTopup ? 'Wallet Top-up' : merchantName || 'Payment';

  return (
    <View style={styles.container}>
      {/* Left side: Icon */}
      <View style={styles.iconContainer}>
        <Text style={styles.icon}>{icon}</Text>
      </View>

      {/* Middle: Amount and Description */}
      <View style={styles.details}>
        <Text style={[{ color: amountColor, fontWeight: 'bold' }, styles.amount]}>
          {amountPrefix}{Number(inrAmount ?? 0).toFixed(2)}
        </Text>
        <Text style={styles.description}>{description}</Text>
      </View>

      {/* Right side: Time and Status */}
      <View style={styles.rightSide}>
        <Text style={styles.time}>{formatTime(createdAt)}</Text>
        {status === 'success' && (
          <Text style={styles.checkMark}>✓</Text>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1E2A45',
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#1E2A45',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  icon: {
    fontSize: 20,
  },
  details: {
    flex: 1,
  },
  amount: {
    fontSize: 18,
    marginBottom: 4,
  },
  description: {
    fontSize: 14,
    color: '#8892A4',
  },
  rightSide: {
    alignItems: 'flex-end',
  },
  time: {
    fontSize: 12,
    color: '#8892A4',
    marginBottom: 2,
  },
  checkMark: {
    color: '#27AE60',
    fontSize: 14,
  },
});

export default TransactionRow;