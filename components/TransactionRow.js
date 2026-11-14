// components/TransactionRow.js
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { toDate, formatTime } from '../src/utils/transactions';

const RED = '#D93025';
const AMBER = '#FFB800';
const GREY = '#8892A4';
const GREEN = '#27AE60';

// A wallet top-up still pending longer than this shows as "Not completed".
const ABANDONED_TOPUP_MINUTES = 30;

// Format an INR amount exactly once: "₹" + number with Indian grouping.
const formatInr = (amount) =>
  '₹' + Number(amount ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const TransactionRow = ({ transaction }) => {
  const { type, inrAmount, merchantName, status, createdAt } = transaction;

  const isTopup = type === 'topup' || type === 'wallet_topup';
  const isSuccess = status === 'success';
  const isFailed = status === 'failed';
  const isPending = status === 'pending' || status === 'processing';

  const txDate = toDate(createdAt);

  // Abandoned top-up: wallet_topup pending for more than 30 minutes (display only).
  const isAbandonedTopup =
    isTopup && isPending && txDate && Date.now() - txDate.getTime() > ABANDONED_TOPUP_MINUTES * 60 * 1000;

  let sign, amountColor, badgeText, badgeColor, description;

  if (isAbandonedTopup) {
    sign = '';
    amountColor = GREY;
    badgeText = null;
    badgeColor = null;
    description = 'Not completed';
  } else if (isFailed) {
    // Failed: neutral sign (no +/-), amount struck through in red, red "Failed" badge.
    sign = '';
    amountColor = RED;
    badgeText = 'Failed';
    badgeColor = RED;
    description = isTopup ? 'Wallet Top-up' : merchantName || 'Payment';
  } else if (isSuccess) {
    // Success: '+' for top-ups, '-' for payments; green for top-ups, white for payments.
    // Never green for any status other than success.
    sign = isTopup ? '+' : '-';
    amountColor = isTopup ? GREEN : '#FFFFFF';
    badgeText = null;
    badgeColor = null;
    description = isTopup ? 'Wallet Top-up' : merchantName || 'Payment';
  } else {
    // Pending / processing: '+' for top-ups, '-' for payments; amber "Processing" badge.
    sign = isTopup ? '+' : '-';
    amountColor = AMBER;
    badgeText = 'Processing';
    badgeColor = AMBER;
    description = isTopup ? 'Wallet Top-up' : merchantName || 'Payment';
  }

  return (
    <View style={styles.container}>
      {/* Left side: Icon */}
      <View style={styles.iconContainer}>
        <Text style={styles.icon}>{isTopup ? '💰' : '💳'}</Text>
      </View>

      {/* Middle: Amount and Description — sign + ₹ formatted exactly once */}
      <View style={styles.details}>
        <Text style={[{ color: amountColor, fontWeight: 'bold' }, styles.amount, isFailed && styles.amountFailed]}>
          {sign}{formatInr(inrAmount)}
        </Text>
        <Text style={[styles.description, isAbandonedTopup && styles.descriptionAbandoned]}>
          {description}
        </Text>
      </View>

      {/* Right side: Time and Status */}
      <View style={styles.rightSide}>
        <Text style={styles.time}>{formatTime(createdAt)}</Text>
        {isSuccess && !isAbandonedTopup && <Text style={styles.checkMark}>✓</Text>}
        {badgeText && (
          <Text style={[styles.badge, { color: badgeColor }]}>{badgeText}</Text>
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
  amountFailed: {
    textDecorationLine: 'through',
  },
  description: {
    fontSize: 14,
    color: '#8892A4',
  },
  descriptionAbandoned: {
    color: GREY,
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
    color: GREEN,
    fontSize: 14,
  },
  badge: {
    fontSize: 11,
    fontWeight: 'bold',
    marginTop: 4,
  },
});

export default TransactionRow;

