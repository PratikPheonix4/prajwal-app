// PRAJWAL — Pay Rupees Across Journeys Without Any Limits
// India's payment, brilliantly simple.
// Founded: May 2026, Bhubaneswar, Odisha, India
// For Dad. December was not the end.

import React, { useState, useEffect, useRef } from 'react';
import { View, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import AsyncStorage from '@react-native-async-storage/async-storage';
import TabBar from './components/TabBar';
import { Button } from './components/UI';

// Screens
import SplashScreen from './screens/SplashScreen';
import OnboardingScreen from './screens/OnboardingScreen';
import HomeScreen from './screens/HomeScreen';
import ScannerScreen from './screens/ScannerScreen';
import ManualEntryScreen from './screens/ManualEntryScreen';
import EnterAmountScreen from './screens/EnterAmountScreen';
import PaymentScreen from './screens/PaymentScreen';
import PaymentConfirmScreen from './screens/PaymentConfirmScreen';
import ProcessingScreen from './screens/ProcessingScreen';
import SuccessScreen from './screens/SuccessScreen';
import HistoryScreen from './screens/HistoryScreen';
import ProfileScreen from './screens/ProfileScreen';
import LoginScreen from './src/screens/auth/LoginScreen';
import RegisterScreen from './src/screens/auth/RegisterScreen';
import PaymentMethodsScreen from './screens/PaymentMethodsScreen';
import EditProfileScreen from './screens/EditProfileScreen';
import WalletScreen from './screens/WalletScreen';
import PassportScanScreen from './screens/PassportScanScreen';
import ConfirmPassportDetails from './screens/ConfirmPassportDetails';

// Context
import { AppProvider } from './context/AppContext';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { getUserProfile } from './services/api';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();
const KycStack = createStackNavigator();

function MainTabs() {
  return (
    <Tab.Navigator
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        lazy: false,
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{ tabBarLabel: 'Home' }}
      />
      <Tab.Screen
        name="Scanner"
        component={ScannerScreen}
        options={{ tabBarLabel: 'Scan' }}
      />
      <Tab.Screen
        name="History"
        component={HistoryScreen}
        options={{ tabBarLabel: 'History' }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ tabBarLabel: 'Profile' }}
      />
    </Tab.Navigator>
  );
}

function MainAppNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        cardStyle: { backgroundColor: '#0A0F2C' },
        transitionSpec: {
          open: { animation: 'timing', config: { duration: 300 } },
          close: { animation: 'timing', config: { duration: 300 } },
        },
        cardStyleInterpolator: ({ current, layouts }) => {
          return {
            cardStyle: {
              transform: [
                {
                  translateX: current.progress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [layouts.screen.width, 0],
                  }),
                },
              ],
            },
          };
        },
      }}
    >
      <Stack.Screen name="Splash" component={SplashScreen} />
      <Stack.Screen name="Onboarding" component={OnboardingScreen} />
      <Stack.Screen name="MainTabs" component={MainTabs} />
      <Stack.Screen name="ManualEntry" component={ManualEntryScreen} options={{ headerShown: false }} />
      <Stack.Screen
        name="EnterAmount"
        component={EnterAmountScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen name="Payment" component={PaymentScreen} />
      <Stack.Screen
        name="PaymentConfirm"
        component={PaymentConfirmScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen name="Processing" component={ProcessingScreen} />
      <Stack.Screen name="Success" component={SuccessScreen} />
      <Stack.Screen
        name="PaymentMethods"
        component={PaymentMethodsScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="EditProfile"
        component={EditProfileScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="Wallet"
        component={WalletScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="PassportScan"
        component={PassportScanScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="ConfirmPassportDetails"
        component={ConfirmPassportDetails}
        options={{ headerShown: false }}
      />
    </Stack.Navigator>
  );
}

function RootNavigator() {
  const { user, loading, isGuest } = useAuth();
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState(null);
  const [showSplash, setShowSplash] = useState(true);
  const [kycRequired, setKycRequired] = useState(null);
  const [kycCheckError, setKycCheckError] = useState(null);
  const checkKycRef = useRef(null);

  useEffect(() => {
    const checkOnboarding = async () => {
      const seen = await AsyncStorage.getItem('hasSeenOnboarding');
      setHasSeenOnboarding(!!seen);
      setTimeout(() => setShowSplash(false), 2500);
    };
    checkOnboarding();
  }, []);

  const checkKyc = async () => {
    // Guests skip KYC entirely — they load the wallet without passport verification.
    if (!user?.uid || isGuest) return;
    try {
      setKycCheckError(null);
      const res = await getUserProfile();
      if (res.success && res.user) {
        const kyc = res.user.kyc;
        setKycRequired(kyc?.kycStatus !== 'self_declared' && kyc?.kycStatus !== 'verified');
      }
    } catch (e) {
      setKycCheckError('Failed to check KYC status. Please try again.');
    }
  };

  checkKycRef.current = checkKyc;

  useEffect(() => {
    checkKyc();
  }, [user]);


  const completeOnboarding = async () => {
    await AsyncStorage.setItem('hasSeenOnboarding', 'true');
    setHasSeenOnboarding(true);
  };

  if (loading) {
    return <SplashScreen />;
  }

  if (showSplash) {
    return <SplashScreen />;
  }

  if (!hasSeenOnboarding) {
    return (
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Onboarding">
          {props => <OnboardingScreen {...props}
            onComplete={completeOnboarding} />}
        </Stack.Screen>
      </Stack.Navigator>
    );
  }

  if (!user) {
    return (
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Register" component={RegisterScreen} />
      </Stack.Navigator>
    );
  }



  if (user && kycCheckError) {
    return (
      <View style={{ flex: 1, backgroundColor: '#0A0F2C', justifyContent: 'center', alignItems: 'center', padding: 24 }}>
        <Text style={{ color: '#FFB800', fontSize: 20, fontWeight: '700', textAlign: 'center', marginBottom: 8 }}>
          KYC check failed
        </Text>
        <Text style={{ color: '#8892A4', fontSize: 15, textAlign: 'center', marginBottom: 24 }}>
          Could not verify your KYC status. Please try again.
        </Text>
        <Button title="Try again" onPress={() => checkKycRef.current?.()} />
      </View>
    );
  }

  if (user && kycRequired === null) {
    return <SplashScreen />;
  }

  if (user && !isGuest && kycRequired === true) {
    return (
      <KycStack.Navigator screenOptions={{ headerShown: false }}>
        <KycStack.Screen name="PassportScan" component={PassportScanScreen} />
        <KycStack.Screen name="ConfirmPassportDetails" component={ConfirmPassportDetails} />
        <KycStack.Screen name="MainTabs" component={MainTabs} />
        <KycStack.Screen name="Payment" component={PaymentScreen} />
        <KycStack.Screen name="Wallet" component={WalletScreen} />
      </KycStack.Navigator>
    );
  }

  return <MainAppNavigator />;
}

export default function App() {
  const [fontsLoaded] = useFonts({
    ...Ionicons.font,
  });

  if (!fontsLoaded) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <AppProvider>
          <GestureHandlerRootView style={{ flex: 1 }}>
            <NavigationContainer>
              <StatusBar style="light" backgroundColor="#0A0F2C" />
              <RootNavigator />
            </NavigationContainer>
          </GestureHandlerRootView>
        </AppProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}