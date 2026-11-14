import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { ViewShot } from 'react-native-view-shot';
import { PrajwalLogo } from './Icons';

const NAVY = '#0A0F2C';
const GOLD = '#FFB800';
const WHITE = '#FFFFFF';
const MUTED = '#8892A4';
const GREEN = '#10B981';

/**
 * Off-screen receipt card for sharing.
 *
 * Displays only safe, non-sensitive payment data:
 *   status, date/time, transaction ID, merchant name, masked UPI ID,
 *   amount (user's currency + INR), method.
 *
 * Never includes: wallet balance, uid, email, full card number, full UPI ID.
 */
export const ReceiptCard = ({
  status,
  dateTime,
  transactionId,
  merchantName,
  upiId,
  amount,
  currency = 'INR',
  inrAmount,
  method,
}) => {
  // Mask UPI ID: keep first char + domain, hide the rest (e.g. j***@okaxis).
  const maskedUpiId = upiId ? String(upiId).replace(/^([^@]).*(@.*)$/, '$1***$2') : null;

  const formatAmount = (val, cur) => {
    const num = Number(val ?? 0);
    if (!Number.isFinite(num)) return '—';
    if (cur === 'INR') {
      return '₹' + num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
    return num.toFixed(2) + ' ' + cur;
  };

  return (
    <ViewShot options={{ format: 'png', quality: 0.8 }}>
      <View style={styles.container}>
        <View style={styles.header}>
          <PrajwalLogo size={36} color={GOLD} />
          <Text style={styles.title}>PRAJWAL</Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Payment Receipt</Text>

          <View style={styles.row}>
            <Text style={styles.label}>Status</Text>
            <Text style={[styles.value, { color: status === 'success' ? GREEN : GOLD }]}>
              {status ? String(status).charAt(0).toUpperCase() + String(status).slice(1) : '—'}
            </Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Date / Time</Text>
            <Text style={styles.value}>{dateTime || '—'}</Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Transaction ID</Text>
            <Text style={styles.value}>#{transactionId || '—'}</Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Merchant</Text>
            <Text style={styles.value}>{merchantName || '—'}</Text>
          </View>

          {maskedUpiId && (
            <View style={styles.row}>
              <Text style={styles.label}>UPI ID</Text>
              <Text style={styles.value}>{maskedUpiId}</Text>
            </View>
          )}

          <View style={styles.row}>
            <Text style={styles.label}>Amount</Text>
            <Text style={styles.value}>{formatAmount(amount, currency)}</Text>
          </View>

          {inrAmount != null && (
            <View style={styles.row}>
              <Text style={styles.label}>Amount (INR)</Text>
              <Text style={styles.value}>{formatAmount(inrAmount, 'INR')}</Text>
            </View>
          )}

          <View style={styles.row}>
            <Text style={styles.label}>Method</Text>
            <Text style={styles.value}>
              {method
                ? `Wallet (funded by ${method.network} •••• ${method.last4})`
                : 'Wallet'}
            </Text>
          </View>
        </View>

        <View style={styles.footer}>
          <PrajwalLogo size={24} color={MUTED} />
          <Text style={styles.footerText}>PRAJWAL — Secure Payments</Text>
        </View>
      </View>
    </ViewShot>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: NAVY,
    padding: 20,
    minWidth: 320,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    color: WHITE,
    fontSize: 20,
    fontWeight: '800',
    marginLeft: 8,
    letterSpacing: 1,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    marginVertical: 16,
  },
  section: {},
  sectionTitle: {
    color: GOLD,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.06)',
  },
  label: {
    color: MUTED,
    fontSize: 13,
    fontWeight: '600',
  },
  value: {
    color: WHITE,
    fontSize: 14,
    fontWeight: '600',
  },
  footer: {
    marginTop: 24,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
  },
  footerText: {
    color: MUTED,
    fontSize: 11,
    marginTop: 6,
  },
});

