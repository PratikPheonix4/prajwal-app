import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  StyleSheet,
  ActivityIndicator,
  StatusBar,
} from 'react-native';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';
import { createUserProfile } from '../../../services/api';
import Watermark from '../../components/Watermark';
import CountryPicker from '../../components/CountryPicker';
import { getCurrencyForCountry } from '../../constants/countries';
import KeyboardScreen from '../../components/KeyboardScreen';

const NAVY = '#0A1630';
const NAVY_LIGHT = '#13244A';
const GOLD = '#D4AF37';
const MUTED = '#8A97B5';
const BORDER = '#243764';

export default function RegisterScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [country, setCountry] = useState({ name: 'United States', code: 'US' });
  const [passportNumber, setPassportNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { setUserProfile } = useAuth();

  const handleRegister = async () => {
    setError('');

    if (!name.trim()) {
      setError('Please enter your full name');
      return;
    }
    if (!email.trim()) {
      setError('Please enter your email address');
      return;
    }
    if (!password) {
      setError('Please create a password');
      return;
    }
    if (!confirmPassword) {
      setError('Please confirm your password');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (!country || !country.name) {
      setError('Please select a country');
      return;
    }

    setLoading(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth, email, password
      );
      const user = userCredential.user;

      // CountryPicker returns {name, code}; backend expects a string country name
      const countryString = country.name;

      // Create user profile via backend API (requires auth token)
      const response = await createUserProfile({
        name: name.trim(),
        email: email,
        country: countryString,
        phone: '', // optional
      });

      if (!response.success) {
        throw new Error(response.message || 'Failed to create user profile');
      }

      // Set user profile in context
      setUserProfile({
        uid: user.uid,
        name: name.trim(),
        email: email,
        country: countryString,
        passportNumber: passportNumber.trim(),
        walletBalance: 0,
        kycStatus: 'pending',
        currency: getCurrencyForCountry(countryString),
      });

      // Navigation handled by AuthContext in App.js
    } catch (err) {
      console.log('REGISTER ERROR', err.code, err.message, err.response?.data);

      let message = 'Registration failed. Please try again.';

      // Firebase Auth error codes
      if (err.code === 'auth/email-already-in-use') {
        message = 'This email is already registered. Try signing in.';
      } else if (err.code === 'auth/weak-password') {
        message = 'Password must be at least 6 characters.';
      } else if (err.code === 'auth/invalid-email') {
        message = 'Please enter a valid email address.';
      } else if (err.code === 'auth/network-request-failed') {
        message = 'Network error. Check your connection.';
      } else if (err.response?.data?.message) {
        // Backend error with message in response body
        message = err.response.data.message;
      } else if (err.message && err.message !== 'Failed to create user profile') {
        // Backend error message from handleErrorResponse (fetch)
        message = err.message;
      }

      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardScreen
      style={styles.flex}
      contentContainerStyle={styles.container}
    >
      <StatusBar barStyle="light-content" backgroundColor={NAVY} />
        <View style={styles.header}>
          <Text style={styles.title}>Welcome</Text>
          <Text style={styles.subtitle}>Create your account to get started</Text>
        </View>

        {/* Inline error */}
        {error && (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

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
             <CountryPicker value={country} onChange={setCountry} />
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

        <Watermark />
    </KeyboardScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: NAVY },
  container: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: (StatusBar.currentHeight || 44) + 72,
    paddingBottom: 32,
  },
  header: { marginBottom: 24 },
  title: { color: '#FFFFFF', fontSize: 28, fontWeight: '700' },
  subtitle: { color: MUTED, fontSize: 15, marginTop: 4 },
  form: { paddingBottom: 4 },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    color: '#C9D2E6',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 4,
  },
  input: {
    backgroundColor: NAVY_LIGHT,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: '#FFFFFF',
    fontSize: 16,
  },
  picker: {
    backgroundColor: NAVY_LIGHT,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BORDER,
    color: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  errorContainer: {
    marginBottom: 12,
    paddingHorizontal: 24,
  },
  errorText: {
    color: '#FF6B6B',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
  },
  button: {
    backgroundColor: GOLD,
    borderRadius: 12,
    paddingVertical: 18,
    alignItems: 'center',
    marginHorizontal: 0,
    marginBottom: 24,
  },
  buttonText: {
    color: NAVY,
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },
});
