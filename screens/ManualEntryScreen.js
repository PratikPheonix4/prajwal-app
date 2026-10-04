import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackIcon } from '../components/Icons';
import { Button } from '../components/UI';

const UPI_SUFFIXES = ['@paytm', '@upi', '@oksbi', '@ybl', '@ibl'];

export default function ManualEntryScreen({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const [upiId, setUpiId] = useState('');
  const [merchantName, setMerchantName] = useState('');
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');
  const [focusedField, setFocusedField] = useState(null);

  const handleSuffixPress = (suffix) => {
    const currentId = upiId.split('@')[0];
    setUpiId(`${currentId}${suffix}`);
  };

  const handleProceed = () => {
    setError('');

    if (!upiId.trim()) {
      setError('Please enter a UPI ID');
      return;
    }

    if (!upiId.includes('@')) {
      setError('Please enter a valid UPI ID (e.g. name@upi)');
      return;
    }

    navigation.navigate('Payment', {
      merchant: {
        name: merchantName || upiId.split('@')[0],
        upiId: upiId.trim().toLowerCase(),
        verified: false,
      },
      amount: amount || '',
    });
  };

  const isValid = upiId.includes('@') && upiId.trim().length > 0;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <View style={[styles.content, { paddingTop: insets.top, paddingBottom: insets.bottom + 20 }]}>
        <ScrollView
          style={styles.scrollView}
          keyboardShouldPersistTaps={false}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <BackIcon />
            </TouchableOpacity>
            <Text style={styles.title}>Enter UPI ID</Text>
          </View>

          {/* Subtitle */}
          <Text style={styles.subtitle}>Pay any merchant directly</Text>

          {/* Input Card */}
          <View style={styles.inputCard}>
            {/* UPI ID Field */}
            <View style={styles.fieldContainer}>
              <Text style={styles.fieldLabel}>UPI ID</Text>
              <TextInput
                style={[
                  styles.input,
                  focusedField === 'upiId' && styles.inputFocused,
                  error && styles.inputError,
                ]}
                value={upiId}
                onChangeText={setUpiId}
                placeholder="example@upi or 9876543210@paytm"
                placeholderTextColor="#8892A4"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                onFocus={() => setFocusedField('upiId')}
                onBlur={() => setFocusedField(null)}
              />
              {error && <Text style={styles.errorText}>{error}</Text>}
            </View>

            {/* UPI Suffixes */}
            <View style={styles.suffixContainer}>
              {UPI_SUFFIXES.map((suffix) => (
                <TouchableOpacity
                  key={suffix}
                  style={styles.suffixPill}
                  onPress={() => handleSuffixPress(suffix)}
                >
                  <Text style={styles.suffixText}>{suffix}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Merchant Name Field */}
            <View style={styles.fieldContainer}>
              <Text style={styles.fieldLabel}>Merchant Name (optional)</Text>
              <TextInput
                style={[
                  styles.input,
                  focusedField === 'merchantName' && styles.inputFocused,
                ]}
                value={merchantName}
                onChangeText={setMerchantName}
                placeholder="Shop or person name"
                placeholderTextColor="#8892A4"
                onFocus={() => setFocusedField('merchantName')}
                onBlur={() => setFocusedField(null)}
              />
            </View>

            {/* Amount Field */}
            <View style={styles.fieldContainer}>
              <Text style={styles.fieldLabel}>Amount (₹)</Text>
              <TextInput
                style={[
                  styles.input,
                  focusedField === 'amount' && styles.inputFocused,
                ]}
                value={amount}
                onChangeText={setAmount}
                placeholder="0.00"
                placeholderTextColor="#8892A4"
                keyboardType="decimal-pad"
                onFocus={() => setFocusedField('amount')}
                onBlur={() => setFocusedField(null)}
              />
            </View>
          </View>

          {/* Proceed Button */}
          <Button
            title="Proceed to Pay →"
            onPress={handleProceed}
            style={[styles.proceedButton, !isValid && styles.proceedButtonDisabled]}
            textStyle={!isValid && styles.proceedButtonTextDisabled}
          />
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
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
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '700',
    marginLeft: 12,
  },
  subtitle: {
    color: '#8892A4',
    fontSize: 16,
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  inputCard: {
    backgroundColor: '#1A2235',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
  },
  fieldContainer: {
    marginBottom: 20,
  },
  fieldLabel: {
    color: '#8892A4',
    fontSize: 14,
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#0A0F2C',
    color: '#FFFFFF',
    fontSize: 16,
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#252B4C',
  },
  inputFocused: {
    borderColor: '#FFB800',
  },
  inputError: {
    borderColor: '#FF6B6B',
  },
  errorText: {
    color: '#FF6B6B',
    fontSize: 12,
    marginTop: 8,
  },
  suffixContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 20,
  },
  suffixPill: {
    backgroundColor: '#252B4C',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#FFB800',
  },
  suffixText: {
    color: '#FFB800',
    fontSize: 14,
    fontWeight: '600',
  },
  proceedButton: {
    marginBottom: 0,
  },
  proceedButtonDisabled: {
    backgroundColor: '#252B4C',
  },
  proceedButtonTextDisabled: {
    color: '#8892A4',
  },
});
