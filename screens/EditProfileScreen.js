import React, { useEffect, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView,
  Image, Modal, Alert, ActivityIndicator, KeyboardAvoidingView,
  Platform, Linking,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { updateProfile } from 'firebase/auth';
import { auth, db } from '../src/config/firebase';
import { useAuth } from '../src/context/AuthContext';

/* value matches the keys ProfileScreen already uses */
const COUNTRIES = [
  { value: 'USA', label: 'United States', flag: '🇺🇸', currency: 'USD' },
  { value: 'United Kingdom', label: 'United Kingdom', flag: '🇬🇧', currency: 'GBP' },
  { value: 'European Union', label: 'European Union', flag: '🇪🇺', currency: 'EUR' },
  { value: 'UAE', label: 'UAE', flag: '🇦🇪', currency: 'AED' },
  { value: 'Singapore', label: 'Singapore', flag: '🇸🇬', currency: 'SGD' },
  { value: 'Australia', label: 'Australia', flag: '🇦🇺', currency: 'AUD' },
  { value: 'Canada', label: 'Canada', flag: '🇨🇦', currency: 'CAD' },
  { value: 'Other', label: 'Other', flag: '🌍', currency: 'USD' },
];

const normalizeCountry = (c) => {
  if (!c) return 'USA';
  if (c === 'United States' || c === 'United States of America') return 'USA';
  return COUNTRIES.some((x) => x.value === c) ? c : 'Other';
};

export default function EditProfileScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();

  const [name, setName] = useState('');
  const [country, setCountry] = useState('USA');
  const [passport, setPassport] = useState('');
  const [photo, setPhoto] = useState(null);
  const [kycStatus, setKycStatus] = useState('pending');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [countryOpen, setCountryOpen] = useState(false);
  const [photoOpen, setPhotoOpen] = useState(false);

  const selected = COUNTRIES.find((c) => c.value === country) || COUNTRIES[0];
  const initial = (name || user?.email || 'T').trim()[0]?.toUpperCase() || 'T';

  /* Load existing profile */
  useEffect(() => {
    const load = async () => {
      try {
        if (user?.uid) {
          const snap = await getDoc(doc(db, 'users', user.uid));
          const d = snap.exists() ? snap.data() : {};
          setName(d.name || user.displayName || '');
          setCountry(normalizeCountry(d.country));
          setPassport(d.passportNumber || '');
          setPhoto(d.photoURL || null);
          setKycStatus(d.kycStatus || 'pending');
        }
      } catch (e) {
        console.error('Failed to load profile:', e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user?.uid]);

  /* ---------- Photo ---------- */
  const permissionDenied = (what) =>
    Alert.alert(
      'Permission needed',
      `Please allow ${what} access in Settings to add a profile photo.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Open Settings', onPress: () => Linking.openSettings() },
      ]
    );

  const processAsset = async (uri) => {
    try {
      const out = await ImageManipulator.manipulateAsync(
        uri,
        [{ resize: { width: 256 } }],
        { compress: 0.6, format: ImageManipulator.SaveFormat.JPEG, base64: true }
      );
      setPhoto(`data:image/jpeg;base64,${out.base64}`);
    } catch (e) {
      console.error('Image processing failed:', e);
      Alert.alert('Error', 'Could not process that image. Try another one.');
    }
  };

  const takePhoto = async () => {
    setPhotoOpen(false);
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return permissionDenied('camera');
    const res = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!res.canceled && res.assets?.[0]?.uri) await processAsset(res.assets[0].uri);
  };

  const pickFromGallery = async () => {
    setPhotoOpen(false);
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return permissionDenied('photo library');
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!res.canceled && res.assets?.[0]?.uri) await processAsset(res.assets[0].uri);
  };

  const removePhoto = () => {
    setPhotoOpen(false);
    setPhoto(null);
  };

  /* ---------- Save ---------- */
  const handleSave = async () => {
    const cleanName = name.trim();
    if (!cleanName) {
      Alert.alert('Name required', 'Please enter your full name.');
      return;
    }
    const cleanPassport = passport.trim().toUpperCase();
    if (cleanPassport && !/^[A-Z0-9]{6,12}$/.test(cleanPassport)) {
      Alert.alert('Check passport number', 'Use 6-12 letters or digits, no spaces.');
      return;
    }
    try {
      setSaving(true);
      await setDoc(
        doc(db, 'users', user.uid),
        {
          name: cleanName,
          country,
          homeCurrency: selected.currency,
          passportNumber: cleanPassport,
          photoURL: photo || null,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
      try {
        if (auth.currentUser) await updateProfile(auth.currentUser, { displayName: cleanName });
      } catch (e) {
        console.log('displayName update skipped:', e?.message);
      }
      Alert.alert('Saved', 'Your profile has been updated.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (e) {
      console.error('Save failed:', e);
      Alert.alert('Error', 'Could not save your profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color="#FFB800" />
      </View>
    );
  }

  const kycVerified = kycStatus === 'verified';
  const kycTitle = kycVerified
    ? '✅ KYC Verified'
    : kycStatus === 'pending_review'
    ? '🟡 KYC In Review'
    : '🟡 KYC Pending';

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + 8,
          paddingBottom: insets.bottom + 48,
          paddingHorizontal: 20,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Back */}
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>

        {/* Avatar */}
        <View style={styles.avatarSection}>
          <TouchableOpacity activeOpacity={0.85} onPress={() => setPhotoOpen(true)}>
            <View style={styles.avatar}>
              {photo ? (
                <Image source={{ uri: photo }} style={styles.avatarImage} />
              ) : (
                <Text style={styles.avatarText}>{initial}</Text>
              )}
            </View>
            <View style={styles.cameraBadge}>
              <Text style={styles.cameraBadgeText}>📷</Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setPhotoOpen(true)}>
            <Text style={styles.changePhoto}>{photo ? 'Change Photo' : 'Add Photo'}</Text>
          </TouchableOpacity>
        </View>

        {/* Full name */}
        <View style={styles.field}>
          <Text style={styles.label}>Full Name *</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Your full name"
            placeholderTextColor="#5F6A82"
            autoCapitalize="words"
          />
        </View>

        {/* Email */}
        <View style={styles.field}>
          <Text style={styles.label}>Email</Text>
          <View style={[styles.input, styles.inputDisabled]}>
            <Text style={styles.inputDisabledText}>{user?.email || ''}</Text>
          </View>
          <Text style={styles.helper}>Email cannot be changed</Text>
        </View>

        {/* Country */}
        <View style={styles.field}>
          <Text style={styles.label}>Country *</Text>
          <TouchableOpacity
            style={[styles.input, styles.selectRow]}
            activeOpacity={0.8}
            onPress={() => setCountryOpen(true)}
          >
            <Text style={styles.selectText}>
              {selected.flag}  {selected.label}
            </Text>
            <Text style={styles.chevron}>▼</Text>
          </TouchableOpacity>
        </View>

        {/* Passport */}
        <View style={styles.field}>
          <Text style={styles.label}>Passport Number</Text>
          <TextInput
            style={styles.input}
            value={passport}
            onChangeText={(t) => setPassport(t.replace(/[^a-zA-Z0-9]/g, '').toUpperCase())}
            placeholder="Optional"
            placeholderTextColor="#5F6A82"
            autoCapitalize="characters"
            maxLength={12}
          />
        </View>

        {/* Home currency */}
        <View style={styles.field}>
          <Text style={styles.label}>Home Currency</Text>
          <View style={[styles.input, styles.inputDisabled]}>
            <Text style={styles.inputDisabledText}>{selected.currency}</Text>
          </View>
          <Text style={styles.helper}>Set automatically from country</Text>
        </View>

        {/* KYC card */}
        <View style={styles.kycCard}>
          <Text style={styles.kycTitle}>{kycTitle}</Text>
          <Text style={styles.kycBody}>
            {kycVerified
              ? 'Your passport is verified. You can pay at merchants.'
              : 'Verify your passport to unlock payments at merchants.'}
          </Text>
          {!kycVerified && (
            <TouchableOpacity
              style={styles.kycButton}
              onPress={() =>
                /* TODO: navigate to the passport KYC flow once it is built */
                Alert.alert('Coming soon', 'Passport verification will be available shortly.')
              }
            >
              <Text style={styles.kycButtonText}>VERIFY PASSPORT</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Save */}
        <TouchableOpacity
          style={[styles.saveButton, saving && { opacity: 0.7 }]}
          onPress={handleSave}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator size="small" color="#0A0F2C" />
          ) : (
            <Text style={styles.saveText}>SAVE CHANGES</Text>
          )}
        </TouchableOpacity>
      </ScrollView>

      {/* Country picker */}
      <Modal visible={countryOpen} transparent animationType="slide" onRequestClose={() => setCountryOpen(false)}>
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={() => setCountryOpen(false)} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
          <Text style={styles.sheetTitle}>Select Country</Text>
          {COUNTRIES.map((c) => (
            <TouchableOpacity
              key={c.value}
              style={styles.sheetRow}
              onPress={() => {
                setCountry(c.value);
                setCountryOpen(false);
              }}
            >
              <Text style={styles.sheetRowText}>
                {c.flag}  {c.label}
              </Text>
              {country === c.value && <Text style={styles.check}>✓</Text>}
            </TouchableOpacity>
          ))}
        </View>
      </Modal>

      {/* Photo options */}
      <Modal visible={photoOpen} transparent animationType="slide" onRequestClose={() => setPhotoOpen(false)}>
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={() => setPhotoOpen(false)} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
          <Text style={styles.sheetTitle}>Profile Photo</Text>
          <TouchableOpacity style={styles.sheetRow} onPress={takePhoto}>
            <Text style={styles.sheetRowText}>📷  Take Photo</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.sheetRow} onPress={pickFromGallery}>
            <Text style={styles.sheetRowText}>🖼️  Choose from Gallery</Text>
          </TouchableOpacity>
          {photo ? (
            <TouchableOpacity style={styles.sheetRow} onPress={removePhoto}>
              <Text style={[styles.sheetRowText, { color: '#FF5C5C' }]}>🗑️  Remove Photo</Text>
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity style={[styles.sheetRow, styles.sheetCancel]} onPress={() => setPhotoOpen(false)}>
            <Text style={[styles.sheetRowText, { textAlign: 'center', flex: 1 }]}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0F2C' },
  center: { justifyContent: 'center', alignItems: 'center' },

  backButton: { alignSelf: 'flex-start', paddingVertical: 8, paddingRight: 16 },
  backText: { color: '#FFFFFF', fontSize: 26 },

  avatarSection: { alignItems: 'center', marginTop: 8, marginBottom: 36 },
  avatar: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: '#FFB800',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: { width: 110, height: 110 },
  avatarText: { color: '#0A0F2C', fontSize: 40, fontWeight: '700' },
  cameraBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#1A2235',
    borderWidth: 2,
    borderColor: '#0A0F2C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraBadgeText: { fontSize: 15 },
  changePhoto: { color: '#FFB800', fontSize: 16, marginTop: 14 },

  field: { marginBottom: 24 },
  label: { color: '#B6BFD3', fontSize: 15, marginBottom: 8 },
  input: {
    backgroundColor: '#1A2235',
    borderWidth: 1,
    borderColor: '#252B4C',
    borderRadius: 16,
    paddingHorizontal: 18,
    paddingVertical: 16,
    color: '#FFFFFF',
    fontSize: 17,
  },
  inputDisabled: { backgroundColor: '#0F1628' },
  inputDisabledText: { color: '#8892A4', fontSize: 17 },
  helper: { color: '#8892A4', fontSize: 13, marginTop: 6 },

  selectRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  selectText: { color: '#FFFFFF', fontSize: 17 },
  chevron: { color: '#FFB800', fontSize: 14 },

  kycCard: {
    backgroundColor: '#1A2235',
    borderRadius: 20,
    padding: 20,
    marginTop: 8,
    marginBottom: 28,
  },
  kycTitle: { color: '#FFB800', fontSize: 20, fontWeight: '700', marginBottom: 8 },
  kycBody: { color: '#B6BFD3', fontSize: 14, lineHeight: 20, marginBottom: 16 },
  kycButton: {
    backgroundColor: '#FFB800',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  kycButtonText: { color: '#0A0F2C', fontSize: 15, fontWeight: '800', letterSpacing: 1.5 },

  saveButton: {
    backgroundColor: '#FFB800',
    borderRadius: 16,
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveText: { color: '#0A0F2C', fontSize: 17, fontWeight: '800', letterSpacing: 2 },

  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' },
  sheet: {
    backgroundColor: '#1A2235',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  sheetTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '700', marginBottom: 8 },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#252B4C',
  },
  sheetRowText: { color: '#FFFFFF', fontSize: 17 },
  sheetCancel: { borderBottomWidth: 0, marginTop: 4 },
  check: { color: '#FFB800', fontSize: 18, fontWeight: '700' },
});
