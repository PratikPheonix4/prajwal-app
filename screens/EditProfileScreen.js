import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  TextInput, ScrollView, Alert, ActivityIndicator
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../src/context/AuthContext';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '../src/config/firebase';

const EditProfileScreen = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [country, setCountry] = useState('');
  const [passportNumber, setPassportNumber] = useState('');
  const [kycStatus, setKycStatus] = useState('pending');
  const [saving, setSaving] = useState(false);

  const getCurrencyForCountry = (country) => {
    const map = {
      'USA': 'USD', 'United Kingdom': 'GBP',
      'European Union': 'EUR', 'UAE': 'AED',
      'Singapore': 'SGD', 'Australia': 'AUD',
      'Canada': 'CAD', 'Other': 'USD'
    };
    return map[country] || 'USD';
  };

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

const [showCountryDropdown, setShowCountryDropdown] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      if (user?.uid) {
        try {
          const snap = await getDoc(doc(db, 'users', user.uid));
          if (snap.exists()) {
            const data = snap.data();
            setName(data.name || '');
            setEmail(data.email || user.email || '');
            setCountry(data.country || '');
            setPassportNumber(data.passportNumber || '');
            setKycStatus(data.kycStatus || 'pending');
          }
        } catch (error) {
          console.error('Error loading profile:', error);
        }
      }
    };

    loadProfile();
  }, [user]);

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Name cannot be empty');
      return;
    }

    try {
      setSaving(true);
      await updateDoc(doc(db, 'users', user.uid), {
        name: name.trim(),
        country: country,
        passportNumber: passportNumber.trim(),
        currency: getCurrencyForCountry(country),
        updatedAt: new Date().toISOString()
      });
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
  const firstLetter = displayName[0].toUpperCase();

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollViewContent}>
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
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.saveText}>Save</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Avatar Section */}
        <View style={styles.avatarSection}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{firstLetter}</Text>
          </View>
          <TouchableOpacity
            style={styles.changePhotoButton}
            onPress={() => Alert.alert('Coming Soon', 'Photo changing functionality will be available soon.', [{ text: 'OK' }])}
          >
            <Text style={styles.changePhotoText}>Change Photo</Text>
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
              value={email}
              onChangeText={setEmail}
              editable={false}
              autoCapitalize="none"
              keyboardType="email-address"
            />
            <Text style={styles.note}>Email cannot be changed</Text>
          </View>

          {/* Country Selector */}
<Text style={styles.fieldLabel}>Country *</Text>
<TouchableOpacity
  style={styles.input}
  onPress={() => setShowCountryDropdown(!showCountryDropdown)}
>
  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
    <View style={{ backgroundColor: 'transparent' }}>
      <Text style={{ color: '#FFFFFF', fontSize: 16, flex: 1 }}>
        {COUNTRIES.find(c => c.value === country)?.label || 'Select your country'}
      </Text>
    </View>
    <Text style={{ color: '#FFB800', fontSize: 16 }}>
      {showCountryDropdown ? '▲' : '▼'}
    </Text>
  </View>
</TouchableOpacity>

{showCountryDropdown && (
  <View style={{
    color: '#FFFFFF',
    backgroundColor: '#1A2235',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FFB800',
    marginTop: 4,
    maxHeight: 280,
    overflow: 'hidden',
  }}>
    <ScrollView nestedScrollEnabled={true} showsVerticalScrollIndicator={false}>
      {COUNTRIES.map((item) => (
        <TouchableOpacity
          key={item.value}
          style={{
            padding: 14,
            borderBottomWidth: 1,
            borderBottomColor: '#252B4C',
            backgroundColor: country === item.value ? '#FFB80015' : 'transparent',
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
          onPress={() => {
            setCountry(item.value);
            setShowCountryDropdown(false);
          }}
        >
          <Text style={{ color: '#FFFFFF', fontSize: 15 }}>
            {item.label}
          </Text>
          {country === item.value && (
            <Text style={{ color: '#FFB800', fontSize: 16 }}>✓</Text>
          )}
        </TouchableOpacity>
      ))}
    </ScrollView>
  </View>
)}

          {/* Passport Number */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Passport Number</Text>
            <TextInput
              style={styles.input}
              placeholder="Optional"
              value={passportNumber}
              onChangeText={setPassportNumber}
            />
          </View>

          {/* Home Currency */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Home Currency</Text>
            <TextInput
              style={[styles.input, styles.readonlyInput]}
              placeholder="Auto-set from country"
              value={getCurrencyForCountry(country)}
              editable={false}
            />
            <Text style={styles.note}>Set automatically from country</Text>
          </View>

        </View>

        {/* KYC Status Card */}
        <View style={styles.kycCard}>
          {kycStatus === 'pending' ? (
            <>
              <View style={styles.kycHeader}>
                <Text style={styles.kycPendingDot}>🟡</Text>
                <Text style={styles.kycPendingText}>KYC Pending</Text>
              </View>
              <Text style={styles.kycDescription}>
                Complete passport verification to unlock full payment limits
              </Text>
              <TouchableOpacity
                style={styles.kycButton}
                onPress={() => Alert.alert('Coming Soon', 'KYC verification functionality will be available soon.', [{ text: 'OK' }])}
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

        {/* Spacer at bottom */}
        <View style={{ height: 24 }} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0F2C', // Navy background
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
  },
  saveText: {
    color: '#FFB800', // Gold
    fontSize: 16,
    fontWeight: '600',
  },
  avatarSection: {
    alignItems: 'center',
    padding: 24,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#FFB800', // Gold
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  avatarText: {
    color: '#0A0F2C',
    fontSize: 36,
    fontWeight: '700',
  },
  changePhotoButton: {
    paddingVertical: 4,
  },
  changePhotoText: {
    color: '#FFB800', // Gold
    fontSize: 14,
  },
  form: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  inputGroup: {
    marginBottom: 24,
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
    marginTop: 4,
  },
  countrySelector: {
    backgroundColor: '#1A2235',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#252B4C',
    paddingHorizontal: 16,
    paddingVertical: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  countryText: {
    color: '#FFFFFF',
    fontSize: 16,
  },
  countryArrow: {
    color: '#8892A4',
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
    color: '#FFB800', // Gold
    fontSize: 16,
    fontWeight: '600',
  },
  kycVerifiedDot: {
    fontSize: 18,
    marginRight: 8,
  },
  kycVerifiedText: {
    color: '#4CAF50', // Green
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
    backgroundColor: '#FFB800', // Gold
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  kycButtonText: {
    color: '#0A0F2C',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default EditProfileScreen;