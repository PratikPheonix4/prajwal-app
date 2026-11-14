import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput, Alert,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../src/context/AuthContext';
import { Button } from '../components/UI';
import { submitKycPassport } from '../services/api';
import KeyboardScreen from '../src/components/KeyboardScreen';

/* Convert ISO YYYY-MM-DD -> MRZ-style readably for input display, and back. */
const isoToReadable = (iso) => {
  if (!iso || iso === '—') return '';
  const parts = String(iso).split('-');
  if (parts.length !== 3) return '';
  return `${parts[2]}/${parts[1]}/${parts[0]}`; // DD/MM/YYYY
};

const readableToIso = (ddmmyyyy) => {
  const v = String(ddmmyyyy || '').trim();
  const m = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return null;
  const dd = String(Number(m[1])).padStart(2, '0');
  const mm = String(Number(m[2])).padStart(2, '0');
  const yyyy = m[3];
  return `${yyyy}-${mm}-${dd}`;
};

export default function ConfirmPassportDetails({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const { user, setIsGuest } = useAuth();

  const [submitting, setSubmitting] = useState(false);

  // Form state seeded from the scanned passport data.
  const [form, setForm] = useState({
    surname: '',
    givenNames: '',
    nationality: '',
    passportNumber: '',
    dateOfBirth: '',      // DD/MM/YYYY for input
    sex: '',
    expiryDate: '',       // DD/MM/YYYY for input
    issuingCountry: '',
  });

  // Clear sensitive passport data from component state on unmount.
  useEffect(() => {
    const passport = route.params?.passport || {};
    setForm({
      surname: passport.surname || '',
      givenNames: passport.givenNames || '',
      nationality: passport.nationality || '',
      passportNumber: passport.passportNumber || '',
      dateOfBirth: isoToReadable(passport.dateOfBirth),
      sex: passport.sex || '',
      expiryDate: isoToReadable(passport.expiryDate),
      issuingCountry: passport.issuingCountry || '',
    });
    return () => {
      setForm({
        surname: '', givenNames: '', nationality: '', passportNumber: '',
        dateOfBirth: '', sex: '', expiryDate: '', issuingCountry: '',
      });
    };
  }, [route.params]);

  const field = (key, label, keyboardType = 'default') => {
    const value = form[key];
    return (
      <View key={key} style={styles.fieldGroup}>
        <Text style={styles.fieldLabel}>{label}</Text>
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={(t) => setForm((prev) => ({ ...prev, [key]: t }))}
          keyboardType={keyboardType}
          autoCapitalize="characters"
          spellCheck={false}
          autoCorrect={false}
        />
      </View>
    );
  };

  const handleRescan = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  const handleConfirm = useCallback(async () => {
    const {
      surname, givenNames, nationality, passportNumber, dateOfBirth,
      sex, expiryDate, issuingCountry,
    } = form;

    if (!surname.trim() || !givenNames.trim() || !nationality.trim() ||
      !passportNumber.trim() || !dateOfBirth.trim() || !sex.trim() ||
      !expiryDate.trim() || !issuingCountry.trim()) {
      Alert.alert('Incomplete', 'Please fill in every field before confirming.');
      return;
    }

    const dobIso = readableToIso(dateOfBirth);
    const expiryIso = readableToIso(expiryDate);
    if (!dobIso || !expiryIso) {
      Alert.alert('Invalid date', 'Please enter dates in DD/MM/YYYY format.');
      return;
    }

    const now = new Date();
    now.setUTCHours(0, 0, 0, 0);
    const dob = new Date(dobIso + 'T00:00:00Z');
    const expiry = new Date(expiryIso + 'T00:00:00Z');
    if (!(dob < now)) {
      Alert.alert('Invalid date', 'Date of birth must be in the past.');
      return;
    }
    if (!(expiry > now)) {
      Alert.alert('Invalid date', 'Expiry date must be in the future.');
      return;
    }

    const payload = {
      surname: surname.trim(),
      givenNames: givenNames.trim(),
      nationality: nationality.trim().toUpperCase(),
      passportNumber: passportNumber.trim(),
      dateOfBirth: dobIso,
      sex: sex.trim().toUpperCase(),
      expiryDate: expiryIso,
      issuingCountry: issuingCountry.trim().toUpperCase(),
    };

    setSubmitting(true);
    try {
      // POST only confirmed fields to the backend. uid comes from the token,
      // never from the client.
      const response = await submitKycPassport(payload);

      if (!response.success) {
        throw new Error(response.message || 'Failed to save KYC details');
      }

      // Clear sensitive data from local state after submit.
      setForm({
        surname: '', givenNames: '', nationality: '', passportNumber: '',
        dateOfBirth: '', sex: '', expiryDate: '', issuingCountry: '',
      });

      // A guest who completes KYC is now a normal verified user.
      setIsGuest(false);

      // Continue to the next step of the existing flow (wallet load / home).
      navigation.reset({
        index: 0,
        routes: [{ name: 'MainTabs' }],
      });
    } catch (error) {
      // Avoid echoing passport data in the alert.
      Alert.alert(
        'Could not save KYC details',
        error.message || 'Please try again.',
        [{ text: 'OK', onPress: () => setSubmitting(false) }]
      );
      setSubmitting(false);
    }
  }, [form, navigation]);

  return (
    <KeyboardScreen
      style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
      contentContainerStyle={styles.content}
    >
        <View style={styles.card}>
          <Text style={styles.icon}>📄</Text>
          <Text style={styles.title}>Confirm passport details</Text>
          <Text style={styles.body}>
            Review and correct the scanned details. These are sent to PRAJWAL
            for KYC. Your passport number is stored only as a hashed value
            plus last-4 digits; the raw MRZ text and images are never stored.
          </Text>

          {field('surname', 'Surname')}
          {field('givenNames', 'Given names')}
          {field('nationality', 'Nationality (3-letter code)')}
          {field('passportNumber', 'Passport number')}
          {field('dateOfBirth', 'Date of birth (DD/MM/YYYY)', 'numeric')}
          {field('sex', 'Sex (M / F / X)')}
          {field('expiryDate', 'Expiry date (DD/MM/YYYY)', 'numeric')}
          {field('issuingCountry', 'Issuing country (3-letter code)')}

          {submitting ? (
            <View style={styles.submittingRow}>
              <ActivityIndicator size="small" color="#FFB800" />
              <Text style={styles.submittingText}>Verifying with PRAJWAL…</Text>
            </View>
          ) : (
            <>
              <Button title="Confirm" onPress={handleConfirm} style={styles.primaryButton} />
              <TouchableOpacity style={styles.secondaryButton} onPress={handleRescan}>
                <Text style={styles.secondaryButtonText}>Rescan passport</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </KeyboardScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0F2C',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 32,
    alignItems: 'center',
    minHeight: '100%',
  },
  card: {
    backgroundColor: '#1A2235',
    borderRadius: 16,
    padding: 20,
    width: '100%',
    maxWidth: 420,
    alignItems: 'center',
  },
  icon: {
    fontSize: 56,
    marginBottom: 12,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 8,
  },
  body: {
    color: '#8892A4',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  fieldGroup: {
    width: '100%',
    marginBottom: 14,
    alignItems: 'flex-start',
  },
  fieldLabel: {
    color: '#8892A4',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 6,
    alignSelf: 'flex-start',
  },
  input: {
    width: '100%',
    backgroundColor: '#0A0F2C',
    borderWidth: 1,
    borderColor: '#252B4C',
    borderRadius: 10,
    color: '#FFFFFF',
    fontSize: 15,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  primaryButton: {
    width: '100%',
    marginTop: 6,
  },
  secondaryButton: {
    marginTop: 10,
  },
  secondaryButtonText: {
    color: '#8892A4',
    fontSize: 15,
    fontWeight: '600',
  },
  submittingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 8,
  },
  submittingText: {
    color: '#FFB800',
    fontSize: 15,
    fontWeight: '700',
  },
});
