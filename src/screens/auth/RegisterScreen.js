import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert, StyleSheet, ActivityIndicator } from 'react-native';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';
import { useNavigation } from '@react-navigation/native';

export default function RegisterScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [country, setCountry] = useState('USA');
  const [passportNumber, setPassportNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const { setUserProfile } = useAuth();
  const navigation = useNavigation();

  const handleRegister = async () => {
    if (!name || !email || !password || !confirmPassword || !country) {
      Alert.alert('Error', 'Please fill all required fields');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters');
      return;
    }
    setLoading(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth, email, password
      );
      const user = userCredential.user;

      // Save profile to Firestore
      await setDoc(doc(db, 'users', user.uid), {
        uid: user.uid,
        name: name,
        email: email,
        country: country,
        passportNumber: passportNumber || '',
        walletBalance: 0,
        kycStatus: 'pending',
        currency: getCurrencyForCountry(country),
        createdAt: new Date().toISOString()
      });

      // Set user profile in context
      setUserProfile({
        uid: user.uid,
        name: name,
        email: email,
        country: country,
        passportNumber: passportNumber || '',
        walletBalance: 0,
        kycStatus: 'pending',
        currency: getCurrencyForCountry(country),
      });

      // Navigation handled by AuthContext in App.js
    } catch (error) {
      let message = 'Registration failed.';
      if (error.code === 'auth/email-already-in-use')
        message = 'An account with this email already exists.';
      if (error.code === 'auth/weak-password')
        message = 'Password is too weak.';
      Alert.alert('Registration Failed', message);
    } finally {
      setLoading(false);
    }
  };

  const getCurrencyForCountry = (country) => {
    const map = {
      'USA': 'USD', 'United Kingdom': 'GBP',
      'European Union': 'EUR', 'UAE': 'AED',
      'Singapore': 'SGD', 'Australia': 'AUD',
      'Canada': 'CAD', 'Other': 'USD'
    };
    return map[country] || 'USD';
  };

  const selectCountry = () => {
    Alert.alert(
      'Select Country',
      'Choose your country',
      [
        { text: '🇺🇸 USA', onPress: () => setCountry('USA') },
        { text: '🇬🇧 United Kingdom', onPress: () => setCountry('United Kingdom') },
        { text: '🇪🇺 European Union', onPress: () => setCountry('European Union') },
        { text: '🇦🇪 UAE', onPress: () => setCountry('UAE') },
        { text: '🇸🇬 Singapore', onPress: () => setCountry('Singapore') },
        { text: '🇦🇺 Australia', onPress: () => setCountry('Australia') },
        { text: '🇨🇦 Canada', onPress: () => setCountry('Canada') },
        { text: 'Others', onPress: () => setCountry('Other') },
        { text: 'Cancel', style: 'cancel' }
      ]
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Create Account</Text>
      </View>

      {/* Form */}
      <View style={styles.form}>
        {/* Full Name */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Full Name</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter your full name"
            value={name}
            onChangeText={setName}
          />
        </View>

        {/* Email */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter your email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
          />
        </View>

        {/* Password */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Password</Text>
          <TextInput
            style={styles.input}
            placeholder="Create password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />
        </View>

        {/* Confirm Password */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Confirm Password</Text>
          <TextInput
            style={styles.input}
            placeholder="Confirm password"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry
          />
        </View>

        {/* Country Selector */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Country</Text>
          <TouchableOpacity
            style={styles.picker}
            onPress={selectCountry}
          >
            <Text style={styles.pickerText}>
              {country}
            </Text>
            <Text style={styles.pickerArrow}>▼</Text>
          </TouchableOpacity>
        </View>

        {/* Passport Number */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Passport Number (Optional)</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter your passport number"
            value={passportNumber}
            onChangeText={setPassportNumber}
          />
        </View>
      </View>

      {/* Register Button */}
      <TouchableOpacity style={styles.button} onPress={handleRegister} disabled={loading}>
        {loading ? (
          <ActivityIndicator size="small" color="#FFFFFF" />
        ) : (
          <Text style={styles.buttonText}>CREATE ACCOUNT</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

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
  form: {
    padding: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    color: '#8892A4',
    fontSize: 14,
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#1A2235',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#252B4C',
    paddingHorizontal: 16,
    paddingVertical: 16,
    color: '#FFFFFF',
    fontSize: 16,
  },
  picker: {
    backgroundColor: '#1A2235',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#252B4C',
    color: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  button: {
    backgroundColor: '#FFB800', // Gold
    borderRadius: 12,
    paddingVertical: 18,
    alignItems: 'center',
    marginHorizontal: 20,
    marginBottom: 24,
  },
  buttonText: {
    color: '#0A0F2C',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  pickerText: {
    color: '#FFFFFF',
    fontSize: 16,
  },
  pickerArrow: {
    color: '#8892A4',
    fontSize: 16,
    marginLeft: 8,
  },
});