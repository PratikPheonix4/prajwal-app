import React, { useState, useCallback, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../components/UI';
import { parse } from 'mrz';

/* Lazily load the native MRZ scanner so the app never crashes at startup or
   import time if react-native-view-shot / rn-mrz-scanner native modules are
   not linked in the current build. Populated on first scan attempt. */
let scanMRZ = null;
let scanMRZError = null;
const loadScanner = async () => {
  if (scanMRZ || scanMRZError) return;
  try {
    const mod = await import('rn-mrz-scanner');
    scanMRZ = mod.scanMRZ;
  } catch (error) {
    scanMRZError = error;
    console.error('MRZ scanner native module unavailable:', error.message);
  }
};

/* Convert MRZ YYMMDD -> ISO YYYY-MM-DD using the standard MRZ century
   heuristic (00-49 => 2000s, 50-99 => 1900s). */
const nowForCentury = new Date();
const mrzDateToIso = (yyMMdd, isExpiry = false) => {
  const yy = Number(yyMMdd.slice(0, 2));
  const mm = Number(yyMMdd.slice(2, 4));
  const dd = Number(yyMMdd.slice(4, 6));
  let year = 2000 + yy;
  if (!isExpiry) {
    const d20 = new Date(year, mm - 1, dd);
    if (d20 > nowForCentury) {
      year = 1900 + yy;
    }
  }
  return `${String(year).padStart(4, '0')}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
};

const formatDateReadable = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso + 'T00:00:00Z');
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
};

export default function PassportScanScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const [view, setView] = useState('intro'); // intro | scanning | retry | result
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState(null);
  const [parsed, setParsed] = useState(null);

  const goToIntro = useCallback(() => {
    setView('intro');
    setError(null);
    setParsed(null);
    setScanning(false);
  }, []);

  const handleScanPress = useCallback(async () => {
    await loadScanner();
    if (!scanMRZ) {
      Alert.alert(
        'Scanner unavailable',
        'Passport scanning is not available in this build. Rebuild with `npx expo run:android` after installing rn-mrz-scanner.',
        [{ text: 'OK' }]
      );
      return;
    }
    setView('scanning');
    setScanning(true);
    setError(null);
    try {
      const mrzText = await scanMRZ({ instructionText: 'Place both MRZ lines inside the frame' });
      const result = parse(mrzText, { autocorrect: false });

      // Accept only TD3 passports.
      if (result.format !== 'TD3') {
        throw new Error('Not a passport (expected a TD3 passport MRZ).');
      }

      // All MRZ check digits must pass (covers document number, DOB, expiry, composite).
      if (!result.valid) {
        throw new Error('MRZ check digits failed. Please rescan with a clearer image.');
      }

      const f = result.fields || {};
      const passportNumber = f.documentNumber || '';
      const issuingCountry = f.issuingState || '';
      const nationality = f.nationality || '';
      const birthDateIso = f.birthDate ? mrzDateToIso(String(f.birthDate).replace(/</g, '')) : null;
      const expiryDateIso = f.expirationDate ? mrzDateToIso(String(f.expirationDate).replace(/</g, ''), true) : null;

      // Reject expired passports.
      if (expiryDateIso) {
        const expiry = new Date(expiryDateIso + 'T00:00:00Z');
        const today = new Date();
        today.setUTCHours(0, 0, 0, 0);
        if (!(expiry > today)) {
          throw new Error('This passport appears to be expired.');
        }
      }

      setParsed({
        surname: (f.lastName || '').replace(/</g, ' ').trim(),
        givenNames: (f.firstName || '').replace(/</g, ' ').trim(),
        nationality,
        passportNumber,
        dateOfBirth: birthDateIso || '—',
        sex: f.sex || '—',
        expiryDate: expiryDateIso || '—',
        issuingCountry,
      });
      setView('result');
    } catch (error) {
      // User cancelled — return silently to intro with no error.
      if (error && error.code === 'ERR_CANCELLED') {
        goToIntro();
        return;
      }
      setScanning(false);
      setView('retry');
      setError(error && error.message ? error.message : 'Could not read the passport. Please try again.');
    } finally {
      if (view === 'scanning') setScanning(false);
    }
  }, [goToIntro, view]);

  const handleRescan = useCallback(() => {
    setView('scanning');
    setScanning(true);
    setError(null);
    handleScanPress();
  }, [handleScanPress]);

  const handleConfirm = useCallback(() => {
    if (!parsed) return;
    navigation.navigate('ConfirmPassportDetails', { passport: parsed });
    // Clear sensitive parsed data from local state once handed off.
    setParsed(null);
    setView('intro');
  }, [navigation, parsed]);

  const handleSampleData = useCallback(() => {
    setParsed({
      surname: 'PATEL',
      givenNames: 'RAHUL KUMAR',
      nationality: 'IND',
      passportNumber: 'Z1234567',
      dateOfBirth: '1990-05-17',
      sex: 'M',
      expiryDate: '2032-11-13',
      issuingCountry: 'IND',
    });
    setView('result');
  }, []);

  return (
    <ScrollView
      style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.content}
    >
      {/* ==================== INTRO ==================== */}
      {view === 'intro' && (
        <View style={styles.card}>
          <Text style={styles.icon}>🛂</Text>
          <Text style={styles.title}>Verify your passport</Text>
          <Text style={styles.body}>
            PRAJWAL is built for foreign tourists in India. To load your wallet
            and pay merchants, we need to verify your passport (KYC).
          </Text>
          <Text style={styles.body}>
            We scan the machine-readable zone (MRZ) at the bottom of your
            passport page. The image is not stored and the raw MRZ text is
            never logged or transmitted beyond this device.
          </Text>

          <Button
            title="Scan passport"
            onPress={handleScanPress}
            style={styles.primaryButton}
            disabled={scanning}
          />

          {__DEV__ && (
            <TouchableOpacity
              style={styles.sampleButton}
              onPress={handleSampleData}
              disabled={scanning}
            >
              <Text style={styles.sampleButtonText}>Use sample data (dev only)</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* ==================== SCANNING ==================== */}
      {view === 'scanning' && (
        <View style={styles.card}>
          <ActivityIndicator size="large" color="#FFB800" />
          <Text style={styles.scanningText}>Scanning passport MRZ…</Text>
          <Text style={styles.scanningSubtext}>
            Hold both bottom MRZ lines inside the frame with even light.
          </Text>
        </View>
      )}

      {/* ==================== RETRY ==================== */}
      {view === 'retry' && error && (
        <View style={styles.card}>
          <Text style={styles.icon}>⚠️</Text>
          <Text style={styles.title}>Could not read passport</Text>
          <Text style={styles.body}>{error}</Text>
          <Text style={styles.tipsTitle}>Tips</Text>
          <View style={styles.tips}>
            <Text style={styles.tip}>• Lay the passport on a flat, dark surface</Text>
            <Text style={styles.tip}>• Avoid glare and shadows on the MRZ lines</Text>
            <Text style={styles.tip}>• Make sure both bottom lines are fully in frame</Text>
            <Text style={styles.tip}>• Use good, even lighting</Text>
          </View>
          <Button title="Rescan" onPress={handleRescan} style={styles.primaryButton} />
          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={goToIntro}
          >
            <Text style={styles.secondaryButtonText}>Back to intro</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* ==================== RESULT / PRE-CONFIRM ==================== */}
      {view === 'result' && parsed && (
        <View style={styles.card}>
          <Text style={styles.icon}>📄</Text>
          <Text style={styles.title}>Passport scanned</Text>
          <Text style={styles.body}>
            Review the details below before we send them to PRAJWAL. No image
            or raw MRZ text is stored or transmitted.
          </Text>
          <Button title="Confirm details" onPress={handleConfirm} style={styles.primaryButton} />
          <TouchableOpacity style={styles.secondaryButton} onPress={handleRescan}>
            <Text style={styles.secondaryButtonText}>Rescan</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0F2C',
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
    padding: 24,
    width: '100%',
    maxWidth: 400,
    alignItems: 'center',
  },
  icon: {
    fontSize: 56,
    marginBottom: 16,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 12,
  },
  body: {
    color: '#8892A4',
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 20,
  },
  scanningText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
    marginTop: 12,
    marginBottom: 6,
  },
  scanningSubtext: {
    color: '#8892A4',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  tipsTitle: {
    color: '#FFB800',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginTop: 16,
    marginBottom: 10,
    alignSelf: 'flex-start',
  },
  tips: {
    alignSelf: 'flex-start',
    gap: 6,
    marginBottom: 20,
  },
  tip: {
    color: '#8892A4',
    fontSize: 14,
    lineHeight: 20,
  },
  primaryButton: {
    width: '100%',
    marginTop: 8,
  },
  sampleButton: {
    width: '100%',
    marginTop: 10,
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: '#FFB800',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  sampleButtonText: {
    color: '#FFB800',
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryButton: {
    marginTop: 10,
  },
  secondaryButtonText: {
    color: '#8892A4',
    fontSize: 15,
    fontWeight: '600',
  },
});
