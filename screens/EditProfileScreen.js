import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView,
  Alert, ActivityIndicator, Image, Modal, KeyboardAvoidingView,
  Platform, Linking,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../src/context/AuthContext';
import { updateProfile } from 'firebase/auth';
import { auth } from '../src/config/firebase';
import { getUserProfile, updateUserProfile } from '../services/api';

/* Native photo modules are loaded only when needed, so the app never
   crashes at startup if they are missing in the build you are running. */
const loadPicker = () => {
  try { return require('expo-image-picker'); } catch (e) { return null; }
};
const loadManipulator = () => {
  try { return require('expo-image-manipulator'); } catch (e) { return null; }
};
const photoUnavailable = () =>
  Alert.alert(
    'Photo upload unavailable',
    'This version of the app does not include the photo picker yet. Update Expo Go or rebuild the app, then try again.'
  );

const COUNTRIES = [
  { label: '🇺🇸 United States', value: 'USA', currency: 'USD' },
  { label: '🇬🇧 United Kingdom', value: 'United Kingdom', currency: 'GBP' },
  { label: '🇪🇺 European Union', value: 'European Union', currency: 'EUR' },
  { label: '🇦🇪 United Arab Emirates', value: 'UAE', currency: 'AED' },
  { label: '🇸🇬 Singapore', value: 'Singapore', currency: 'SGD' },
  { label: '🇦🇺 Australia', value: 'Australia', currency: 'AUD' },
  { label: '🇨🇦 Canada', value: 'Canada', currency: 'CAD' },
  { label: '🇯🇵 Japan', value: 'Japan', currency: 'JPY' },
  { label: '🇩🇪 Germany', value: 'Germany', currency: 'EUR' },
  { label: '🇫🇷 France', value: 'France', currency: 'EUR' },
  { label: '🇮🇹 Italy', value: 'Italy', currency: 'EUR' },
  { label: '🇰🇷 South Korea', value: 'South Korea', currency: 'KRW' },
  { label: '🇨🇳 China', value: 'China', currency: 'CNY' },
  { label: '🇷🇺 Russia', value: 'Russia', currency: 'RUB' },
  { label: '🇧🇷 Brazil', value: 'Brazil', currency: 'BRL' },
  { label: '🇿🇦 South Africa', value: 'South Africa', currency: 'ZAR' },
  { label: '🇹🇭 Thailand', value: 'Thailand', currency: 'THB' },
  { label: '🇲🇾 Malaysia', value: 'Malaysia', currency: 'MYR' },
  { label: '🇳🇿 New Zealand', value: 'New Zealand', currency: 'NZD' },
  { label: '🌍 Other', value: 'Other', currency: 'USD' },
];

const getCurrencyForCountry = (country) =>
  COUNTRIES.find((c) => c.value === country)?.currency || 'USD';

const EditProfileScreen = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [country, setCountry] = useState('');
  const [passportNumber, setPassportNumber] = useState('');
  const [photo, setPhoto] = useState(null);
  const [kycStatus, setKycStatus] = useState('pending');
  const [saving, setSaving] = useState(false);
  const [showCountryDropdown, setShowCountryDropdown] = useState(false);
  const [photoSheetOpen, setPhotoSheetOpen] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      if (user?.uid) {
        try {
          const response = await getUserProfile();
          if (response.success && response.user) {
            const data = response.user;
            setName(data.name || '');
            setEmail(data.email || user.email || '');
            setCountry(data.country === 'United States' ? 'USA' : data.country || '');
            setPassportNumber(data.passportNumber || '');
            setPhoto(data.photoURL || null);
            setKycStatus(data.kycStatus || 'pending');
          } else {
            setEmail(user.email || '');
          }
        } catch (error) {
          console.error('Error loading profile:', error);
        }
      }
    };

    loadProfile();
  }, [user]);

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
    const ImageManipulator = loadManipulator();
    if (!ImageManipulator) return photoUnavailable();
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
    setPhotoSheetOpen(false);
    const ImagePicker = loadPicker();
    if (!ImagePicker) return photoUnavailable();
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
    setPhotoSheetOpen(false);
    const ImagePicker = loadPicker();
    if (!ImagePicker) return photoUnavailable();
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
    setPhotoSheetOpen(false);
    setPhoto(null);
  };

  /* ---------- Save ---------- */
  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Name cannot be empty');
      return;
    }

    try {
      setSaving(true);
      const response = await updateUserProfile({
        name: name.trim(),
        country: country,
        passportNumber: passportNumber.trim(),
        currency: getCurrencyForCountry(country),
        photoURL: photo || null,
      });

      if (!response.success) {
        throw new Error(response.message || 'Failed to update profile');
      }

      try {
        if (auth.currentUser) await updateProfile(auth.currentUser, { displayName: name.trim() });
      } catch (e) {
        console.log('displayName update skipped:', e?.message);
      }

      Alert.alert(
        'Profile Updated',
        'Your profile has been saved successfully.',
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } catch (error) {
      console.error('Error saving profile:', error);
      Alert.alert('Error', 'Failed to update profile. Try again.');
    } finally {
      setSaving(false);
    }
  };

  const displayName = name || user?.displayName || user?.email?.split('@')[0] || 'Traveller';
  const firstLetter = (displayName[0] || 'T').toUpperCase();

  return (
    <KeyboardAvoidingView
      style={[styles.container, { paddingTop: insets.top }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollViewContent, { paddingBottom: insets.bottom + 40 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <Text style={styles.backArrow}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Edit Profile</Text>
          <TouchableOpacity
            style={styles.saveButton}
            onPress={handleSave}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator size="small" color="#FFB800" />
            ) : (
              <Text style={styles.saveText}>Save</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Avatar Section */}
        <View style={styles.avatarSection}>
          <TouchableOpacity activeOpacity={0.85} onPress={() => setPhotoSheetOpen(true)}>
            <View style={styles.avatar}>
              {photo ? (
                <Image source={{ uri: photo }} style={styles.avatarImage} />
              ) : (
                <Text style={styles.avatarText}>{firstLetter}</Text>
              )}
            </View>
            <View style={styles.cameraBadge}>
              <Text style={styles.cameraBadgeText}>📷</Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.changePhotoButton}
            onPress={() => setPhotoSheetOpen(true)}
          >
            <Text style={styles.changePhotoText}>{photo ? 'Change Photo' : 'Add Photo'}</Text>
          </TouchableOpacity>
        </View>

        {/* Form Fields */}
        <View style={styles.form}>

          {/* Full Name */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Full Name *</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter your full name"
              placeholderTextColor="#5F6A82"
              value={name}
              onChangeText={setName}
              autoCapitalize="words"
            />
          </View>

          {/* Email */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={[styles.input, styles.disabledInput]}
              placeholder="Enter your email"
              placeholderTextColor="#5F6A82"
              value={email}
              onChangeText={setEmail}
              editable={false}
              autoCapitalize="none"
              keyboardType="email-address"
            />
            <Text style={styles.note}>Email cannot be changed</Text>
          </View>

          {/* Country Selector */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Country *</Text>
            <TouchableOpacity
              style={[styles.input, styles.selectRow]}
              activeOpacity={0.8}
              onPress={() => setShowCountryDropdown(!showCountryDropdown)}
            >
              <Text style={styles.selectText} numberOfLines={1}>
                {COUNTRIES.find((c) => c.value === country)?.label || 'Select your country'}
              </Text>
              <Text style={styles.chevron}>{showCountryDropdown ? '▲' : '▼'}</Text>
            </TouchableOpacity>

            {showCountryDropdown && (
              <View style={styles.dropdown}>
                <ScrollView nestedScrollEnabled showsVerticalScrollIndicator={false}>
                  {COUNTRIES.map((item) => (
                    <TouchableOpacity
                      key={item.value}
                      style={[
                        styles.dropdownRow,
                        country === item.value && styles.dropdownRowActive,
                      ]}
                      onPress={() => {
                        setCountry(item.value);
                        setShowCountryDropdown(false);
                      }}
                    >
                      <Text style={styles.dropdownText}>{item.label}</Text>
                      {country === item.value && <Text style={styles.check}>✓</Text>}
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}
          </View>

          {/* Passport Number */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Passport Number</Text>
            <TextInput
              style={styles.input}
              placeholder="Optional"
              placeholderTextColor="#5F6A82"
              value={passportNumber}
              onChangeText={setPassportNumber}
              autoCapitalize="characters"
            />
          </View>

          {/* Home Currency */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Home Currency</Text>
            <TextInput
              style={[styles.input, styles.readonlyInput]}
              placeholder="Auto-set from country"
              placeholderTextColor="#5F6A82"
              value={getCurrencyForCountry(country)}
              editable={false}
            />
            <Text style={styles.note}>Set automatically from country</Text>
          </View>

        </View>

        {/* KYC Status Card */}
        <View style={styles.kycCard}>
          {kycStatus !== 'verified' ? (
            <>
              <View style={styles.kycHeader}>
                <Text style={styles.kycPendingDot}>🟡</Text>
                <Text style={styles.kycPendingText}>
                  {kycStatus === 'pending_review' ? 'KYC In Review' : 'KYC Pending'}
                </Text>
              </View>
              <Text style={styles.kycDescription}>
                Complete passport verification to unlock full payment limits
              </Text>
              <TouchableOpacity
                style={styles.kycButton}
                onPress={() =>
                  /* TODO: open the passport KYC flow once it is built */
                  Alert.alert('Coming Soon', 'KYC verification functionality will be available soon.', [{ text: 'OK' }])
                }
              >
                <Text style={styles.kycButtonText}>Start KYC Verification →</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <View style={styles.kycHeader}>
                <Text style={styles.kycVerifiedDot}>🟢</Text>
                <Text style={styles.kycVerifiedText}>KYC Verified</Text>
              </View>
              <Text style={styles.kycDescriptionVerified}>
                Your identity has been verified
              </Text>
            </>
          )}
        </View>
      </ScrollView>

      {/* Photo options sheet */}
      <Modal
        visible={photoSheetOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setPhotoSheetOpen(false)}
      >
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={() => setPhotoSheetOpen(false)}
        />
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
          <TouchableOpacity
            style={[styles.sheetRow, { borderBottomWidth: 0 }]}
            onPress={() => setPhotoSheetOpen(false)}
          >
            <Text style={[styles.sheetRowText, { flex: 1, textAlign: 'center' }]}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0F2C',
  },
  scrollView: {
    flex: 1,
  },
  scrollViewContent: {
    paddingBottom: 24,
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
  saveButton: {
    padding: 8,
    minWidth: 48,
    alignItems: 'center',
  },
  saveText: {
    color: '#FFB800',
    fontSize: 16,
    fontWeight: '600',
  },
  avatarSection: {
    alignItems: 'center',
    paddingTop: 32,
    paddingBottom: 32,
  },
  avatar: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: '#FFB800',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: 110,
    height: 110,
  },
  avatarText: {
    color: '#0A0F2C',
    fontSize: 40,
    fontWeight: '700',
  },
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
  cameraBadgeText: {
    fontSize: 15,
  },
  changePhotoButton: {
    paddingVertical: 4,
    marginTop: 14,
  },
  changePhotoText: {
    color: '#FFB800',
    fontSize: 15,
  },
  form: {
    paddingHorizontal: 20,
  },
  inputGroup: {
    marginBottom: 24,
  },
  label: {
    color: '#B6BFD3',
    fontSize: 14,
    marginBottom: 8,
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
  disabledInput: {
    backgroundColor: '#0D1528',
    borderColor: '#1E2A45',
    color: '#8892A4',
  },
  readonlyInput: {
    backgroundColor: '#0D1528',
    borderColor: '#1E2A45',
    color: '#8892A4',
  },
  note: {
    color: '#8892A4',
    fontSize: 12,
    marginTop: 6,
  },
  selectRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  selectText: {
    color: '#FFFFFF',
    fontSize: 16,
    flex: 1,
    marginRight: 12,
  },
  chevron: {
    color: '#FFB800',
    fontSize: 14,
  },
  dropdown: {
    backgroundColor: '#1A2235',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FFB800',
    marginTop: 8,
    maxHeight: 280,
    overflow: 'hidden',
  },
  dropdownRow: {
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#252B4C',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dropdownRowActive: {
    backgroundColor: '#FFB80015',
  },
  dropdownText: {
    color: '#FFFFFF',
    fontSize: 15,
  },
  check: {
    color: '#FFB800',
    fontSize: 16,
  },
  kycCard: {
    backgroundColor: '#1A2235',
    borderRadius: 16,
    padding: 20,
    marginHorizontal: 20,
    marginTop: 8,
    marginBottom: 24,
  },
  kycHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  kycPendingDot: {
    fontSize: 18,
    marginRight: 8,
  },
  kycPendingText: {
    color: '#FFB800',
    fontSize: 16,
    fontWeight: '600',
  },
  kycVerifiedDot: {
    fontSize: 18,
    marginRight: 8,
  },
  kycVerifiedText: {
    color: '#4CAF50',
    fontSize: 16,
    fontWeight: '600',
  },
  kycDescription: {
    color: '#8892A4',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 16,
  },
  kycDescriptionVerified: {
    color: '#8892A4',
    fontSize: 14,
  },
  kycButton: {
    backgroundColor: '#FFB800',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  kycButtonText: {
    color: '#0A0F2C',
    fontSize: 16,
    fontWeight: '600',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  sheet: {
    backgroundColor: '#1A2235',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  sheetTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
  },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#252B4C',
  },
  sheetRowText: {
    color: '#FFFFFF',
    fontSize: 17,
  },
});

export default EditProfileScreen;