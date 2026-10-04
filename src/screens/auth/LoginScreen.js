import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert, StyleSheet, Image } from 'react-native';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';
import { useNavigation } from '@react-navigation/native';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { logout } = useAuth();
  const navigation = useNavigation();

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please fill all fields');
      return;
    }
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
      // Navigation handled by AuthContext in App.js
    } catch (error) {
      let message = 'Login failed. Please try again.';
      if (error.code === 'auth/user-not-found') message = 'No account found with this email.';
      if (error.code === 'auth/wrong-password') message = 'Incorrect password.';
      if (error.code === 'auth/invalid-email') message = 'Invalid email address.';
      Alert.alert('Login Failed', message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Top: PRAJWAL flame emoji + wordmark */}
      <View style={styles.header}>
        <Text style={styles.flame}>���🔥</Text>
        <Text style={styles.wordmark}>PRAJWAL</Text>
      </View>

      {/* Tagline */}
      <Text style={styles.tagline}>India's payment, brilliantly simple.</Text>

      {/* Spacer */}
      <View style={styles.spacer} />

      {/* Welcome Back */}
      <Text style={styles.welcomeBack}>Welcome Back</Text>
      <Text style={styles.subText}>Sign in to your account</Text>

      {/* Email Input */}
      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          placeholder="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />
      </View>

      {/* Password Input */}
      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          placeholder="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />
      </View>

      {/* Forgot Password? */}
      <TouchableOpacity style={styles.forgotPassword} onPress={() => Alert.alert('Coming Soon')}>
        <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
      </TouchableOpacity>

      {/* SIGN IN Button */}
      <TouchableOpacity style={styles.button} onPress={handleLogin} disabled={loading}>
        <Text style={styles.buttonText}>{loading ? 'Signing in...' : 'SIGN IN'}</Text>
      </TouchableOpacity>

      {/* Divider with "or" */}
      <View style={styles.dividerContainer}>
        <View style={styles.dividerLine} />
        <Text style={styles.orText}>or</Text>
        <View style={styles.dividerLine} />
      </View>

      {/* Create Account Button */}
      <TouchableOpacity style={styles.outlineButton} onPress={() => navigation.navigate('Register')}>
        <Text style={styles.outlineButtonText}>Create Account</Text>
      </TouchableOpacity>

      {/* Continue as Guest */}
      <Text style={styles.guestText}>Continue as Guest</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0F2C', // Navy background
    padding: 24,
    justifyContent: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  flame: {
    fontSize: 28,
    marginRight: 8,
  },
  wordmark: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFB800', // Gold
  },
  tagline: {
    textAlign: 'center',
    color: '#8892A4', // Muted text
    fontSize: 16,
    marginBottom: 40,
  },
  spacer: {
    height: 20,
  },
  welcomeBack: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
  },
  subText: {
    color: '#8892A4',
    textAlign: 'center',
    marginBottom: 24,
  },
  inputContainer: {
    backgroundColor: '#1A2235', // Dark card
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#252B4C',
    marginBottom: 16,
    paddingHorizontal: 12,
  },
  input: {
    color: '#FFFFFF',
    fontSize: 16,
    paddingVertical: 16,
  },
  forgotPassword: {
    alignSelf: 'flex-end',
    marginBottom: 24,
  },
  forgotPasswordText: {
    color: '#FFB800',
    fontSize: 14,
  },
  button: {
    backgroundColor: '#FFB800', // Gold
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  buttonText: {
    color: '#0A0F2C',
    fontSize: 16,
    fontWeight: 'bold',
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 24,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#252B4C',
  },
  orText: {
    color: '#8892A4',
    fontSize: 14,
    marginHorizontal: 12,
  },
  outlineButton: {
    borderWidth: 2,
    borderColor: '#FFB800',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 24,
  },
  outlineButtonText: {
    color: '#FFB800',
    fontSize: 16,
    fontWeight: 'bold',
  },
  guestText: {
    color: '#8892A4',
    textAlign: 'center',
    fontSize: 14,
  },
});