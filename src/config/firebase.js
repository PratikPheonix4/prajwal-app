import { initializeApp } from 'firebase/app';
import { initializeAuth, getReactNativePersistence } from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyCGJMNrP6bovKxNSvm835YBasZ_1FBHdvY",
  authDomain: "prajwal-app-93d3f.firebaseapp.com",
  projectId: "prajwal-app-93d3f",
  storageBucket: "prajwal-app-93d3f.firebasestorage.app",
  messagingSenderId: "980861438790",
  appId: "1:980861438790:web:4807e5143075cc4c227347"
};

const app = initializeApp(firebaseConfig);
export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage)
});
export const db = getFirestore(app);
export default app;