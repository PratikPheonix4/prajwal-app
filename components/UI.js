import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

export const Button = ({ title, onPress, variant = 'filled', style, textStyle }) => (
  <TouchableOpacity
    style={[styles.button, variant === 'outline' && styles.outlineButton, style]}
    onPress={onPress}
    activeOpacity={0.8}
  >
    <Text style={[styles.buttonText, variant === 'outline' && styles.outlineText, textStyle]}>
      {title}
    </Text>
  </TouchableOpacity>
);

export const Card = ({ children, style }) => (
  <View style={[styles.card, style]}>{children}</View>
);

export const WalletCard = ({ balance, foreignBalance, currency = 'USD' }) => (
  <LinearGradient
    colors={['#1a2340', '#0d1528', '#111827']}
    start={{ x: 0, y: 0 }}
    end={{ x: 1, y: 1 }}
    style={styles.walletCard}
  >
    <View style={styles.walletBorder} />
    <Text style={styles.walletLabel}>Available Balance</Text>
    <Text style={styles.walletBalance}>{balance}</Text>
    <Text style={styles.walletForeign}>≈ {foreignBalance} {currency}</Text>
    <Text style={styles.walletWatermark}>PRAJWAL</Text>
  </LinearGradient>
);

export const StatCard = ({ label, value, icon }) => (
  <View style={styles.statCard}>
    <Text style={styles.statValue}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
);

export const TransactionItem = ({ icon, merchant, amount, foreignAmount, time, status }) => (
  <View style={styles.transactionItem}>
    <View style={styles.transactionDot} />
    <View style={styles.transactionLeft}>
      <Text style={styles.transactionIcon}>{icon}</Text>
      <View>
        <Text style={styles.transactionMerchant}>{merchant}</Text>
        <Text style={styles.transactionTime}>{time}</Text>
      </View>
    </View>
    <View style={styles.transactionRight}>
      <Text style={styles.transactionAmount}>{amount}</Text>
      {foreignAmount && <Text style={styles.transactionForeign}>{foreignAmount}</Text>}
      {status === 'success' && (
        <Text style={styles.transactionStatus}>✓</Text>
      )}
    </View>
  </View>
);

export const MenuItem = ({ icon, label, onPress }) => (
  <TouchableOpacity style={styles.menuItem} onPress={onPress}>
    <View style={styles.menuItemLeft}>
      <Text style={styles.menuIcon}>{icon}</Text>
      <Text style={styles.menuLabel}>{label}</Text>
    </View>
  </TouchableOpacity>
);

export const CurrencySelector = ({ currencies, selectedCurrency, onSelect }) => (
  <ScrollView
    horizontal
    showsHorizontalScrollIndicator={false}
    contentContainerStyle={styles.currencySelector}
  >
    {currencies.map((currency) => (
      <TouchableOpacity
        key={currency.code}
        style={[
          styles.currencyPill,
          selectedCurrency === currency.code && styles.currencyPillActive,
        ]}
        onPress={() => onSelect(currency.code)}
      >
        <Text style={styles.currencyFlag}>{currency.flag}</Text>
        <Text
          style={[
            styles.currencyCode,
            selectedCurrency === currency.code && styles.currencyCodeActive,
          ]}
        >
          {currency.code}
        </Text>
      </TouchableOpacity>
    ))}
  </ScrollView>
);

export const ConversionCard = ({ fromAmount, fromCurrency, toAmount, toCurrency, rate, fee, total }) => (
  <View style={styles.conversionCard}>
    <View style={styles.conversionRow}>
      <Text style={styles.conversionLabel}>You pay</Text>
      <Text style={styles.conversionValue}>
        {fromAmount} {fromCurrency}
      </Text>
    </View>
    <View style={styles.conversionArrow}>
      <Text style={styles.conversionArrowText}>→</Text>
    </View>
    <View style={styles.conversionRow}>
      <Text style={styles.conversionLabel}>They receive</Text>
      <Text style={styles.conversionValue}>
        {toAmount} {toCurrency}
      </Text>
    </View>
    <View style={styles.conversionDivider} />
    <View style={styles.conversionDetails}>
      <Text style={styles.conversionDetailText}>Rate: 1 {fromCurrency} = {rate} {toCurrency}</Text>
      <Text style={styles.conversionDetailText}>PRAJWAL fee: {fee} (1.7%)</Text>
      <Text style={styles.conversionDetailText}>Total: {total} {fromCurrency}</Text>
    </View>
  </View>
);

export const FilterPill = ({ label, active, onPress }) => (
  <TouchableOpacity
    style={[styles.filterPill, active && styles.filterPillActive]}
    onPress={onPress}
  >
    <Text style={[styles.filterPillText, active && styles.filterPillTextActive]}>
      {label}
    </Text>
  </TouchableOpacity>
);

export const DemoBadge = () => (
  <View style={styles.demoBadge}>
    <Text style={styles.demoBadgeText}>DEMO</Text>
  </View>
);

export const AmountInput = ({ value, onChange, placeholder = '0' }) => (
  <View style={styles.amountInputContainer}>
    <Text style={styles.amountInputPrefix}>₹</Text>
    <TextInput
      style={styles.amountInput}
      value={value}
      onChangeText={onChange}
      placeholder={placeholder}
      placeholderTextColor="#8892A4"
      keyboardType="decimal-pad"
    />
  </View>
);

const styles = StyleSheet.create({
  button: {
    backgroundColor: '#FFB800',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlineButton: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: '#FFB800',
  },
  buttonText: {
    color: '#0A0F2C',
    fontSize: 16,
    fontWeight: '700',
  },
  outlineText: {
    color: '#FFB800',
  },
  card: {
    backgroundColor: '#1A2235',
    borderRadius: 16,
    padding: 16,
  },
  walletCard: {
    borderRadius: 20,
    padding: 24,
    position: 'relative',
    overflow: 'hidden',
  },
  walletBorder: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#FFB800',
    opacity: 0.4,
  },
  walletLabel: {
    color: '#8892A4',
    fontSize: 14,
    marginBottom: 8,
  },
  walletBalance: {
    color: '#FFFFFF',
    fontSize: 36,
    fontWeight: '700',
    marginBottom: 4,
  },
  walletForeign: {
    color: '#FFB800',
    fontSize: 16,
    opacity: 0.8,
  },
  walletWatermark: {
    position: 'absolute',
    bottom: 8,
    right: 16,
    color: '#FFB800',
    fontSize: 24,
    fontWeight: '800',
    opacity: 0.1,
    letterSpacing: 4,
  },
  statCard: {
    backgroundColor: '#1A2235',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    flex: 1,
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: '#1E2D45',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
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
  transactionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#252B4C',
  },
  transactionDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10B981',
    marginRight: 12,
  },
  transactionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  transactionIcon: {
    fontSize: 32,
    marginRight: 12,
  },
  transactionMerchant: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  transactionTime: {
    color: '#8892A4',
    fontSize: 12,
  },
  transactionRight: {
    alignItems: 'flex-end',
  },
  transactionAmount: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  transactionForeign: {
    color: '#8892A4',
    fontSize: 12,
  },
  transactionStatus: {
    color: '#10B981',
    fontSize: 16,
    marginTop: 2,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1A2235',
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  menuIcon: {
    fontSize: 24,
    marginRight: 16,
  },
  menuLabel: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  currencySelector: {
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  currencyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    marginRight: 8,
    backgroundColor: '#1A2235',
  },
  currencyPillActive: {
    backgroundColor: '#FFB800',
  },
  currencyFlag: {
    fontSize: 20,
    marginRight: 8,
  },
  currencyCode: {
    color: '#8892A4',
    fontSize: 14,
    fontWeight: '600',
  },
  currencyCodeActive: {
    color: '#0A0F2C',
  },
  conversionCard: {
    backgroundColor: '#1A2235',
    borderRadius: 16,
    padding: 20,
  },
  conversionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  conversionLabel: {
    color: '#8892A4',
    fontSize: 14,
  },
  conversionValue: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  conversionArrow: {
    alignItems: 'center',
    marginVertical: 8,
  },
  conversionArrowText: {
    color: '#FFB800',
    fontSize: 20,
  },
  conversionDivider: {
    height: 1,
    backgroundColor: '#252B4C',
    marginVertical: 12,
  },
  conversionDetails: {
    gap: 4,
  },
  conversionDetailText: {
    color: '#8892A4',
    fontSize: 12,
  },
  filterPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#1A2235',
    marginRight: 8,
  },
  filterPillActive: {
    backgroundColor: '#FFB800',
  },
  filterPillText: {
    color: '#8892A4',
    fontSize: 14,
    fontWeight: '600',
  },
  filterPillTextActive: {
    color: '#0A0F2C',
  },
  demoBadge: {
    backgroundColor: '#FFB800',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  demoBadgeText: {
    color: '#0A0F2C',
    fontSize: 10,
    fontWeight: '700',
  },
  amountInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1A2235',
    borderRadius: 12,
    padding: 16,
    borderWidth: 2,
    borderColor: '#FFB800',
  },
  amountInputPrefix: {
    color: '#FFB800',
    fontSize: 32,
    fontWeight: '700',
    marginRight: 8,
  },
  amountInput: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '700',
    flex: 1,
  },
});

