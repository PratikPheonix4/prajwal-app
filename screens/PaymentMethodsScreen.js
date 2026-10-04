import React from 'react';
import { View, Text, StyleSheet, Alert, TouchableOpacity } from 'react-native';

const PaymentMethodsScreen = ({ navigation }) => {
  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Payment Methods</Text>
      </View>

      {/* Empty State */}
      <View style={styles.emptyState}>
        <Text style={styles.emptyIcon}>💳</Text>
        <Text style={styles.emptyTitle}>No cards added yet</Text>
        <Text style={styles.emptySubtitle}>
          Add your international debit or credit card to pay at any UPI merchant
        </Text>
        <TouchableOpacity style={styles.addButton} onPress={() => {
          Alert.alert(
            'Coming Soon',
            'Card management will be available once PRAJWAL is fully activated with our banking partner.',
            [{ text: 'OK' }]
          );
        }}>
          <Text style={styles.addButtonText}>Add Card +</Text>
        </TouchableOpacity>
      </View>

      {/* Supported Cards */}
      <View style={styles.supportedSection}>
        <Text style={styles.supportedText}>We accept</Text>
        <View style={styles.cardLogos}>
          <View style={styles.cardBox}>
            <Text style={styles.cardText}>VISA</Text>
          </View>
          <View style={styles.cardBox}>
            <Text style={styles.cardText}>Mastercard</Text>
          </View>
          <View style={styles.cardBox}>
            <Text style={styles.cardText}>Amex</Text>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0F2C', // Navy background
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    backgroundColor: '#1A2235',
  },
  backButton: {
    padding: 8,
  },
  backArrow: {
    fontSize: 24,
    color: '#FFFFFF',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtitle: {
    color: '#8892A4',
    fontSize: 14,
    marginBottom: 24,
    textAlign: 'center',
    maxWidth: 280,
  },
  addButton: {
    backgroundColor: '#FFB800', // Gold
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  addButtonText: {
    color: '#0A0F2C',
    fontSize: 16,
    fontWeight: '600',
  },
  supportedSection: {
    padding: 20,
  },
  supportedText: {
    color: '#8892A4',
    fontSize: 14,
    marginBottom: 16,
  },
  cardLogos: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  cardBox: {
    backgroundColor: '#1A2235',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    minWidth: 60,
    alignItems: 'center',
  },
  cardText: {
    color: '#FFFFFF',
    fontSize: 12,
    textAlign: 'center',
  },
});

export default PaymentMethodsScreen;