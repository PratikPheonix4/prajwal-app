// PRAJWAL — Pay Rupees Across Journeys Without Any Limits
// India's payment, brilliantly simple.
// Founded: May 2026, Bhubaneswar, Odisha, India
// For Dad. December was not the end.

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Animated,
  Easing,
} from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFonts } from 'expo-font';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Screens
import SplashScreen from './screens/SplashScreen';
import OnboardingScreen from './screens/OnboardingScreen';
import HomeScreen from './screens/HomeScreen';
import ScannerScreen from './screens/ScannerScreen';
import ManualEntryScreen from './screens/ManualEntryScreen';
import PaymentScreen from './screens/PaymentScreen';
import ProcessingScreen from './screens/ProcessingScreen';
import SuccessScreen from './screens/SuccessScreen';
import HistoryScreen from './screens/HistoryScreen';
import ProfileScreen from './screens/ProfileScreen';
import LoginScreen from './src/screens/auth/LoginScreen';
import RegisterScreen from './src/screens/auth/RegisterScreen';
import PaymentMethodsScreen from './screens/PaymentMethodsScreen';
import EditProfileScreen from './screens/EditProfileScreen';
import WalletScreen from './screens/WalletScreen';

// Context
import { AppProvider } from './context/AppContext';
import { AuthProvider, useAuth } from './src/context/AuthContext';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

function MainTabs() {
  return (
    <Tab.Navigator
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#0D1528',
          borderTopColor: '#1E2A45',
          borderTopWidth: 1,
          height: 70,
          paddingBottom: 10,
        },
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

const CustomTabBar = ({ state, descriptors, navigation }) => {
  const tabs = [
    { name: 'Home', label: 'Home' },
    { name: 'Scan', label: 'Scan' },
    { name: 'History', label: 'History' },
    { name: 'Profile', label: 'Profile' },
  ];

  // Scan button pulse animation
  const scanPulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(scanPulse, {
          toValue: 1.12,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(scanPulse, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  return (
    <View style={{
      flexDirection: 'row',
      backgroundColor: '#0D1528',
      borderTopWidth: 1,
      borderTopColor: '#1E2A45',
      paddingBottom: 8,
      paddingTop: 4,
      height: 70,
    }}>
      {state.routes.map((route, index) => {
        const isFocused = state.index === index;
        const isScan = route.name === 'Scan';

        return (
          <TouchableOpacity
            key={route.key}
            onPress={() => navigation.navigate(route.name)}
            style={{
              flex: 1,
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative',
            }}
          >
            {/* Gold glow bar at top when active */}
            {isFocused && (
              <View style={{
                position: 'absolute',
                top: -4,
                width: 40,
                height: 3,
                backgroundColor: '#FFB800',
                borderRadius: 2,
                shadowColor: '#FFB800',
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 1,
                shadowRadius: 8,
                elevation: 8,
              }}/>
            )}

            {/* Scan tab — special circle button */}
            {isScan ? (
              <Animated.View style={{
                width: 54,
                height: 54,
                borderRadius: 27,
                backgroundColor: isFocused ? '#FFB800' : '#1A2235',
                borderWidth: 2,
                borderColor: '#FFB800',
                alignItems: 'center',
                justifyContent: 'center',
                marginTop: -18,
                shadowColor: '#FFB800',
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 0.8,
                shadowRadius: 12,
                elevation: 10,
                transform: [{ scale: scanPulse }],
              }}>
                <Text style={{
                  fontSize: 24,
                  color: isFocused ? '#0A0F2C' : '#FFB800',
                }}>⊡</Text>
              </Animated.View>
            ) : (
              /* Regular tabs */
              <View style={{ alignItems: 'center', gap: 4 }}>
                {tabs[index].name === 'Home' && (
                  <Ionicons
                    name="home"
                    size={22}
                    color={isFocused ? '#FFB800' : '#8892A4'}
                  />
                )}
                {tabs[index].name === 'History' && (
                  <Ionicons
                    name="time-outline"
                    size={22}
                    color={isFocused ? '#FFB800' : '#8892A4'}
                  />
                )}
                {tabs[index].name === 'Profile' && (
                  <Ionicons
                    name="person-outline"
                    size={22}
                    color={isFocused ? '#FFB800' : '#8892A4'}
                  />
                )}
                <Text style={{
                  fontSize: 10,
                  color: isFocused ? '#FFB800' : '#8892A4',
                  fontWeight: isFocused ? '600' : '400',
                }}>
                  {tabs[index].label}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        );
      })}
    </View>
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
      <Stack.Screen name="Payment" component={PaymentScreen} />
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
    </Stack.Navigator>
  );
}

function RootNavigator() {
  const { user, loading } = useAuth();
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState(null);
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    const checkOnboarding = async () => {
      const seen = await AsyncStorage.getItem('hasSeenOnboarding');
      setHasSeenOnboarding(!!seen);
      setTimeout(() => setShowSplash(false), 2500);
    };
    checkOnboarding();
  }, []);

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