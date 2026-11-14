import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  StatusBar,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  signInWithEmailAndPassword,
  signInAnonymously,
  sendPasswordResetEmail,
} from 'firebase/auth';
import { auth } from '../../config/firebase';
import Watermark from '../../components/Watermark';
import KeyboardScreen from '../../components/KeyboardScreen';

const NAVY = '#0A1630';
const NAVY_LIGHT = '#13244A';
const GOLD = '#D4AF37';
const MUTED = '#8A97B5';
const BORDER = '#243764';

function friendlyError(err) {
  switch (err?.code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please try again later.';
    case 'auth/network-request-failed':
      return 'Network error. Check your connection and try again.';
    case 'auth/admin-restricted-operation':
      return "Guest mode isn't available right now.";
    default:
      return 'Something went wrong. Please try again.';
  }
}

export default function LoginScreen() {
  const navigation = useNavigation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [guestLoading, setGuestLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }
    try {
      setLoading(true);
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setLoading(false);
    }
  };

  const handleGuest = async () => {
    setError('');
    try {
      setGuestLoading(true);
      await signInAnonymously(auth);
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setGuestLoading(false);
    }
  };

  const handleForgot = async () => {
    setError('');
    if (!email.trim()) {
      setError('Enter your email above, then tap Forgot password.');
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email.trim());
      Alert.alert(
        'Reset email sent',
        'Check your inbox for a link to reset your password.'
      );
    } catch (e) {
      setError(friendlyError(e));
    }
  };

  return (
    <KeyboardScreen
      style={styles.flex}
      contentContainerStyle={styles.container}
    >
      <StatusBar barStyle="light-content" backgroundColor={NAVY} />
        <View style={styles.header}>
          <Text style={styles.title}>Welcome back</Text>
          <Text style={styles.subtitle}>Sign in to continue</Text>
        </View>

        <Text style={styles.label}>Email</Text>
        <TextInput
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          placeholder="you@example.com"
          placeholderTextColor={MUTED}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          textContentType="emailAddress"
        />

        <Text style={styles.label}>Password</Text>
        <View style={styles.passwordRow}>
          <TextInput
            style={[styles.input, styles.passwordInput]}
            value={password}
            onChangeText={setPassword}
            placeholder="Enter your password"
            placeholderTextColor={MUTED}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            textContentType="password"
          />
          <TouchableOpacity
            style={styles.showBtn}
            onPress={() => setShowPassword((v) => !v)}
          >
            <Text style={styles.showText}>{showPassword ? 'Hide' : 'Show'}</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.forgot} onPress={handleForgot}>
          <Text style={styles.forgotText}>Forgot password?</Text>
        </TouchableOpacity>

        {!!error && <Text style={styles.error}>{error}</Text>}

        <TouchableOpacity
          style={[styles.primaryBtn, loading && styles.disabled]}
          onPress={handleLogin}
          disabled={loading || guestLoading}
          activeOpacity={0.85}
        >
          {loading ? (
            <ActivityIndicator color={NAVY} />
          ) : (
            <Text style={styles.primaryText}>Sign in</Text>
          )}
        </TouchableOpacity>

        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>or</Text>
          <View style={styles.dividerLine} />
        </View>

        <TouchableOpacity
          style={[styles.secondaryBtn, guestLoading && styles.disabled]}
          onPress={handleGuest}
          disabled={loading || guestLoading}
          activeOpacity={0.85}
        >
          {guestLoading ? (
            <ActivityIndicator color={GOLD} />
          ) : (
            <Text style={styles.secondaryText}>Continue as guest</Text>
          )}
        </TouchableOpacity>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Don't have an account? </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Register')}>
            <Text style={styles.footerLink}>Create account</Text>
          </TouchableOpacity>
        </View>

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
  label: { color: '#C9D2E6', fontSize: 13, fontWeight: '600', marginBottom: 8, marginTop: 4 },
  input: {
    backgroundColor: NAVY_LIGHT,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: '#FFFFFF',
    fontSize: 16,
    marginBottom: 12,
  },
  passwordRow: { position: 'relative' },
  passwordInput: { paddingRight: 64 },
  showBtn: { position: 'absolute', right: 16, top: 0, height: 50, justifyContent: 'center' },
  showText: { color: GOLD, fontSize: 14, fontWeight: '600' },
  forgot: { alignSelf: 'flex-end', paddingVertical: 4, marginBottom: 8 },
  forgotText: { color: GOLD, fontSize: 14, fontWeight: '600' },
  error: { color: '#FF6B6B', fontSize: 14, marginBottom: 12 },
  primaryBtn: {
    backgroundColor: GOLD,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 4,
  },
  primaryText: { color: NAVY, fontSize: 16, fontWeight: '700' },
  secondaryBtn: {
    borderWidth: 1.5,
    borderColor: GOLD,
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: 'center',
  },
  secondaryText: { color: GOLD, fontSize: 16, fontWeight: '600' },
  disabled: { opacity: 0.6 },
  dividerRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 20 },
  dividerLine: { flex: 1, height: 1, backgroundColor: BORDER },
  dividerText: { color: MUTED, marginHorizontal: 12, fontSize: 13 },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 28 },
  footerText: { color: MUTED, fontSize: 14 },
  footerLink: { color: GOLD, fontSize: 14, fontWeight: '700' },
});