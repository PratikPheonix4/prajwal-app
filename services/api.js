// TODO: Replace with your actual backend URL
const BASE_URL = __DEV__
  ? 'http://192.168.1.36:3000'
  : 'https://prajwal-backend.railway.app'; // Common Android emulator IP for localhost
// For iOS simulator: 'http://localhost:3000'
// For web: 'http://localhost:3000'
// For real devices, use your machine's IP address on the same network

// NOTE: react-native-razorpay may require ejecting from Expo managed workflow
// For Expo managed workflow, consider using expo-dev-client or ejecting to bare workflow

import { auth } from '../src/config/firebase';

async function getAuthHeaders() {
  const headers = {
    'Content-Type': 'application/json',
  };

  // Try to get current user's ID token
  const user = auth.currentUser;
  if (user) {
    try {
      const idToken = await user.getIdToken();
      headers['Authorization'] = `Bearer ${idToken}`;
    } catch (error) {
      console.warn('Failed to get ID token:', error.message);
    }
  }

  return headers;
}

// Turn a non-ok fetch response into an Error that carries both the HTTP
// status and the backend message, so callers never see "undefined" status.
async function handleErrorResponse(response) {
  const errorData = await response.json().catch(() => ({}));
  const error = new Error(errorData.message || `HTTP error! status: ${response.status}`);
  error.status = response.status;
  throw error;
}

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
    const headers = await getAuthHeaders();
    const response = await fetch(`${BASE_URL}/api/payment/initiate`, {
      method: 'POST',
      headers,
      body: JSON.stringify(paymentData),
    });

    if (!response.ok) {
      await handleErrorResponse(response);
    }

    return await response.json();
  } catch (error) {
    console.error('Error initiating payment:', error);
    throw error;
  }
};

/**
 * Get an FX/fee quote for a wallet top-up without creating a Razorpay order.
 * Body: { currency, inrAmount }
 * Returns { currency, inrAmount, fxRate, foreignAmountMinor, foreignAmountDisplay, breakdown, expiresAt, minimumAmount }.
 */
export const getQuote = async (paymentData) => {
  try {
    const headers = await getAuthHeaders();
    const response = await fetch(`${BASE_URL}/api/payment/quote`, {
      method: 'POST',
      headers,
      body: JSON.stringify(paymentData),
    });

    if (!response.ok) {
      await handleErrorResponse(response);
    }

    return await response.json();
  } catch (error) {
    console.error('Error getting quote:', error);
    throw error;
  }
};

/**
 * Debit the wallet and pay a merchant via UPI (no Razorpay, no fee).
 * Body: { upiId, merchantName, amountInr, idempotencyKey }
 * Returns { success, newBalance, amountInr, merchantName, reference }.
 */
export const payUpi = async (paymentData) => {
  try {
    const headers = await getAuthHeaders();
    const response = await fetch(`${BASE_URL}/api/payment/pay-upi`, {
      method: 'POST',
      headers,
      body: JSON.stringify(paymentData),
    });

    if (!response.ok) {
      await handleErrorResponse(response);
    }

    return await response.json();
  } catch (error) {
    console.error('Error paying UPI:', error);
    throw error;
  }
};

export const verifyPayment = async (paymentData) => {
  try {
    const headers = await getAuthHeaders();
    const response = await fetch(`${BASE_URL}/api/payment/verify`, {
      method: 'POST',
      headers,
      body: JSON.stringify(paymentData),
    });

    if (!response.ok) {
      await handleErrorResponse(response);
    }

    return await response.json();
  } catch (error) {
    console.error('Error verifying payment:', error);
    throw error;
  }
};

export const getPaymentHistory = async () => {
  try {
    const headers = await getAuthHeaders();
    const response = await fetch(`${BASE_URL}/api/payment/history`, {
      method: 'GET',
      headers,
    });

    if (!response.ok) {
      await handleErrorResponse(response);
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching payment history:', error);
    throw error;
  }
};

export const getUserProfile = async () => {
  try {
    const headers = await getAuthHeaders();
    const response = await fetch(`${BASE_URL}/api/user`, {
      method: 'GET',
      headers,
    });

    if (!response.ok) {
      await handleErrorResponse(response);
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching user profile:', error);
    throw error;
  }
};

export const updateUserProfile = async (profileData) => {
  try {
    const headers = await getAuthHeaders();
    const response = await fetch(`${BASE_URL}/api/user`, {
      method: 'PUT',
      headers,
      body: JSON.stringify(profileData),
    });

    if (!response.ok) {
      await handleErrorResponse(response);
    }

    return await response.json();
  } catch (error) {
    console.error('Error updating user profile:', error);
    throw error;
  }
};

export const createUserProfile = async (profileData) => {
  try {
    const headers = await getAuthHeaders();
    const response = await fetch(`${BASE_URL}/api/user/create`, {
      method: 'POST',
      headers,
      body: JSON.stringify(profileData),
    });

    if (!response.ok) {
      await handleErrorResponse(response);
    }

    return await response.json();
  } catch (error) {
    console.error('Error creating user profile:', error);
    throw error;
  }
};