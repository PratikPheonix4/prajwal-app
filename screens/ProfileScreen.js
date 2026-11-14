import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Animated, Alert, Linking, TouchableOpacity, Image } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../src/context/AuthContext';
import { useNavigation } from '@react-navigation/native';
import { useFocusEffect } from '@react-navigation/native';
import { getUserProfile } from '../services/api';
import { MenuItem } from '../components/UI';
import {
  PaymentMethodsIcon,
  ListIcon,
  GlobeIcon,
  LockIcon,
  HelpIcon,
  StarIcon,
} from '../components/Icons';

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const { user, logout } = useAuth();
  const navigation = useNavigation();
  const [userData, setUserData] = useState(null);

  useFocusEffect(
    React.useCallback(() => {
      const fetchProfile = async () => {
        if (user?.uid) {
          try {
            const response = await getUserProfile();
            if (response.success && response.user) {
              setUserData(response.user);
            }
          } catch (error) {
            console.error('Error fetching profile:', error);
          }
        }
      };
      fetchProfile();
    }, [user])
  );

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, []);

  const displayName = userData?.name
    || user?.displayName
    || user?.email?.split('@')[0]
    || 'Traveller';

  const firstLetter = (displayName[0] || 'T').toUpperCase();

  const rawCountry = userData?.country;
  const countryName = typeof rawCountry === 'string'
    ? (rawCountry === 'USA' ? 'United States' : rawCountry)
    : (rawCountry?.name || '');

  const countryFlag = {
    'United States': '🇺🇸', 'United Kingdom': '🇬🇧',
    'European Union': '🇪🇺', 'UAE': '🇦🇪',
    'Singapore': '🇸🇬', 'Australia': '🇦🇺', 'Canada': '🇨🇦',
    'Japan': '🇯🇵', 'Germany': '🇩🇪', 'France': '🇫🇷', 'Italy': '🇮🇹',
    'South Korea': '🇰🇷', 'China': '🇨🇳', 'Russia': '🇷🇺', 'Brazil': '🇧🇷',
    'South Africa': '🇿🇦', 'Thailand': '🇹🇭', 'Malaysia': '🇲🇾',
    'New Zealand': '🇳🇿', 'Other': '🌍'
  }[countryName] || '🌍';

  const countryLabel = countryName || 'International';

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          {/* Powered by UPI One World - Top */}
          <Text style={{
            color: '#8892A4',
            fontSize: 11,
            textAlign: 'center',
            marginTop: 24,
          }}>
            Powered by UPI One World
          </Text>

          {/* Profile Header */}
          <View style={styles.profileHeader}>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => navigation.navigate('EditProfile')}
            >
              <View style={styles.avatar}>
                {userData?.photoURL ? (
                  <Image source={{ uri: userData.photoURL }} style={styles.avatarImage} />
                ) : (
                  <Text style={styles.avatarText}>{firstLetter}</Text>
                )}
              </View>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => {
              navigation.navigate('EditProfile');
            }}>
              <Text style={styles.editProfileText}>
                Edit Profile
              </Text>
            </TouchableOpacity>
            <Text style={styles.name}>{displayName}</Text>
            <Text style={styles.country}>
              {countryFlag} {countryLabel}
            </Text>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>Tourist Account — LIVE</Text>
            </View>
          </View>

          {/* Stats Row */}
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>₹8,270</Text>
              <Text style={styles.statLabel}>Total Spent</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>6</Text>
              <Text style={styles.statLabel}>Merchants</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>1</Text>
              <Text style={styles.statLabel}>Trip</Text>
            </View>
          </View>

          {/* Menu Items */}
          <View style={styles.menu}>
            <MenuItem
              icon={<Text style={{ fontSize: 20 }}>👛</Text>}
              label="My Wallet"
              onPress={() => {
                navigation.navigate('Wallet');
              }}
            />
            <MenuItem
              icon={<PaymentMethodsIcon />}
              label="Payment Methods"
              onPress={() => {
                navigation.navigate('PaymentMethods');
              }}
            />
            <MenuItem
              icon={<ListIcon />}
              label="Transaction History"
              onPress={() => {
                navigation.navigate('History');
              }}
            />
            <MenuItem
              icon={<GlobeIcon />}
              label="Supported Countries"
              onPress={() => {
                Alert.alert(
                  'Supported Countries',
                  '🇺🇸 United States (USD)\n🇬🇧 United Kingdom (GBP)\n🇪🇺 European Union (EUR)\n🇦🇪 UAE (AED)\n🇸🇬 Singapore (SGD)\n🇦🇺 Australia (AUD)\n\nMore countries coming soon.',
                  [{ text: 'OK' }]
                );
              }}
            />
            <MenuItem
              icon={<LockIcon />}
              label="Security & Privacy"
              onPress={() => {
                Alert.alert(
                  'Security & Privacy',
                  '🔒 Your data is encrypted end-to-end.\n\n✓ Passport data stored securely\n✓ Card details never stored\n✓ Firebase authentication\n✓ RBI compliant KYC\n\nFor privacy concerns contact:\nprateekgwip988@gmail.com',
                  [{ text: 'OK' }]
                );
              }}
            />
            <MenuItem
              icon={<HelpIcon />}
              label="Help & Support"
              onPress={() => {
                Alert.alert(
                  'Help & Support',
                  'How can we help you?',
                  [
                    {
                      text: 'Email Support',
                      onPress: () => {
                        Linking.openURL('mailto:prateekgwip988@gmail.com?subject=PRAJWAL Support');
                      }
                    },
                    { text: 'Cancel', style: 'cancel' }
                  ]
                );
              }}
            />
            <MenuItem
              icon={<StarIcon />}
              label="Rate PRAJWAL"
              onPress={() => {
                Alert.alert(
                  'Rate PRAJWAL ⭐',
                  'Enjoying PRAJWAL? Your rating helps us reach more travelers!',
                  [
                    { text: 'Rate 5 Stars ⭐⭐⭐⭐⭐', onPress: () => {} },
                    { text: 'Later', style: 'cancel' }
                  ]
                );
              }}
            />
          </View>

          {/* Logout Button */}
          <TouchableOpacity
            style={styles.logoutButton}
            onPress={() => {
              Alert.alert(
                'Sign Out',
                'Are you sure you want to sign out?',
                [
                  {
                    text: 'Sign Out',
                    style: 'destructive',
                    onPress: () => logout()
                  },
                  { text: 'Cancel', style: 'cancel' }
                ]
              );
            }}
          >
            <Text style={styles.logoutText}>Sign Out</Text>
          </TouchableOpacity>

          {/* App Version - Bottom */}
          <Text style={{
            color: '#8892A4',
            fontSize: 11,
            textAlign: 'center',
            marginTop: 24,
            marginBottom: 40,
          }}>
            PRAJWAL v1.0.0 · Made in Bhubaneswar 🔥
          </Text>
        </ScrollView>
      </Animated.View>
    </View>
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
  profileHeader: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#FFB800',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    overflow: 'hidden',
  },
  avatarImage: {
    width: 100,
    height: 100,
  },
  avatarText: {
    color: '#0A0F2C',
    fontSize: 36,
    fontWeight: '700',
  },
  name: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 4,
  },
  country: {
    color: '#8892A4',
    fontSize: 16,
    marginBottom: 12,
  },
  badge: {
    backgroundColor: '#1A2235',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  badgeText: {
    color: '#FFB800',
    fontSize: 12,
    fontWeight: '600',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: '#1A2235',
    marginHorizontal: 20,
    borderRadius: 16,
    paddingVertical: 20,
    marginBottom: 24,
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statValue: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 4,
  },
  statLabel: {
    color: '#8892A4',
    fontSize: 12,
  },
  statDivider: {
    width: 1,
    backgroundColor: '#252B4C',
  },
  menu: {
    marginHorizontal: 20,
    marginBottom: 32,
  },
  logoutButton: {
    marginTop: 24,
    marginHorizontal: 20,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CC0000',
    alignItems: 'center',
  },
  logoutText: {
    color: '#CC0000',
    fontSize: 16,
    fontWeight: '600',
  },
  editProfileText: {
    color: '#FFB800',
    fontSize: 13,
    marginTop: 8,
    marginBottom: 12,
  },
});
