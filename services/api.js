// TODO: Replace with your actual backend URL
const BASE_URL = __DEV__
  ? 'http://192.168.1.33:3000'
  : 'https://prajwal-backend.railway.app'; // Common Android emulator IP for localhost
// For iOS simulator: 'http://localhost:3000'
// For web: 'http://localhost:3000'
// For real devices, use your machine's IP address on the same network

// NOTE: react-native-razorpay may require ejecting from Expo managed workflow
// For Expo managed workflow, consider using expo-dev-client or ejecting to bare workflow

export const getLiveRates = async () => {
  try {
    const response = await fetch(`${BASE_URL}/api/rates`);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching live rates:', error);
    throw error;
  }
};

export const initiatePayment = async (paymentData) => {
  try {
    const response = await fetch(`${BASE_URL}/api/payment/initiate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(paymentData),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error initiating payment:', error);
    throw error;
  }
};

export const verifyPayment = async (paymentData) => {
  try {
    const response = await fetch(`${BASE_URL}/api/payment/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(paymentData),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error verifying payment:', error);
    throw error;
  }
};