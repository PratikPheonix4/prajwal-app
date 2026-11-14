// TODO: Replace with your actual backend URL
const BASE_URL = __DEV__
  ? 'http://192.168.1.33:3000'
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

// Per-endpoint 429 cooldowns. When an endpoint returns 429 we remember the
// Retry-After (seconds) and refuse to re-fetch until it elapses. This avoids
// retry loops and lets the UI keep showing last good values.
const cooldowns = new Map(); // url -> { until: number }

function setCooldown(url, retryAfterSeconds) {
  const seconds = Number.isFinite(retryAfterSeconds) && retryAfterSeconds > 0
    ? retryAfterSeconds
    : 60;
  cooldowns.set(url, { until: Date.now() + seconds * 1000 });
}

function isCoolingDown(url) {
  const entry = cooldowns.get(url);
  return Boolean(entry && Date.now() < entry.until);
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

/**
 * Fetch payment stats for the current user from the backend.
 * Returns { success, stats: { totalPayments, spentInr, avgDailySpendInr,
 * firstPaymentAt, homeCurrency, merchantsPaid, ... } }.
 */
export const getStats = async () => {
  const url = `${BASE_URL}/api/payment/stats`;

  // Respect the 429 cooldown: don't even hit the network while cooling down.
  if (isCoolingDown(url)) {
    return { success: false, rateLimited: true };
  }

  try {
    const headers = await getAuthHeaders();
    const response = await fetch(url, {
      method: 'GET',
      headers,
    });

    if (response.status === 429) {
      // Read Retry-After if present, set a cooldown, and return a rate-limited
      // result instead of throwing — the UI keeps last good values, no banner.
      const retryAfter = parseInt(response.headers.get('retry-after') || '60', 10);
      setCooldown(url, retryAfter);
      return { success: false, rateLimited: true };
    }

    if (!response.ok) {
      await handleErrorResponse(response);
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching payment stats:', error);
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

/**
 * Submit confirmed KYC passport fields to the backend.
 * POST /api/kyc/passport — uid is taken from the Bearer token by the server,
 * never from the client body.
 * Returns the backend JSON response (success, kycStatus, passportNumberLast4, ...).
 */
export const submitKycPassport = async (kycData) => {
  try {
    const headers = await getAuthHeaders();
    const response = await fetch(`${BASE_URL}/api/kyc/passport`, {
      method: 'POST',
      headers,
      body: JSON.stringify(kycData),
    });

    if (!response.ok) {
      await handleErrorResponse(response);
    }

    return await response.json();
  } catch (error) {
    console.error('Error submitting KYC passport:', error);
    throw error;
  }
};