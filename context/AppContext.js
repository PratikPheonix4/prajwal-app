import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  doc, collection, query, where, onSnapshot,
} from 'firebase/firestore';
import { db } from '../src/config/firebase';
import { useAuth } from '../src/context/AuthContext';
import { sortTransactions } from '../src/utils/transactions';
import { initiatePayment, verifyPayment, payUpi, getPaymentHistory, getUserProfile, getQuote } from '../services/api';
import RazorpayCheckout from 'react-native-razorpay';

const AppContext = createContext(null);

export const AppProvider = ({ children }) => {
  const auth = useAuth();
  const user = auth?.user;

  const [balance, setBalance] = useState(0);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  /* Real-time listeners: start on login, stop on logout/unmount */
  useEffect(() => {
    setBalance(0);
    setTransactions([]);

    if (!user?.uid) {
      setLoading(false);
      return undefined;
    }

    setLoading(true);

    const unsubBalance = onSnapshot(
      doc(db, 'users', user.uid),
      (snap) => {
        setBalance(snap.exists() ? Number(snap.data().walletBalance) || 0 : 0);
        setLoading(false);
      },
      (error) => {
        console.error('Error listening to balance:', error);
        setBalance(0);
        setLoading(false);
      }
    );

    const unsubTransactions = onSnapshot(
      query(
        collection(db, 'Transactions'),
        where('userId', '==', user.uid)
      ),
      (snap) => {
        const fetchedTransactions = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setTransactions(sortTransactions(fetchedTransactions));
      },
      (error) => {
        /* If this says "requires an index", open the link in the message */
        console.error('Error listening to transactions:', error);
        setTransactions([]);
      }
    );

    return () => {
      unsubBalance();
      unsubTransactions();
    };
  }, [user?.uid]);

  // Refresh balance and transactions from backend
  const refresh = useCallback(async () => {
    if (!user?.uid) return;
    try {
      const [userRes, historyRes] = await Promise.all([
        getUserProfile(),
        getPaymentHistory(),
      ]);
      if (userRes.success && userRes.user) {
        setBalance(Number(userRes.user.walletBalance) || 0);
      }
      if (historyRes.success && historyRes.transactions) {
        setTransactions(sortTransactions(historyRes.transactions));
      }
    } catch (error) {
      console.error('Failed to refresh wallet data:', error);
    }
  }, [user?.uid]);

  // Initiate payment - calls backend to create Razorpay order
  const initiatePaymentFlow = async (paymentParams) => {
    try {
      const response = await initiatePayment(paymentParams);
      if (!response.success) {
        throw new Error(response.message || 'Failed to initiate payment');
      }
      return response;
    } catch (error) {
      console.error('Error initiating payment:', error);
      throw error;
    }
  };

  // Verify payment - calls backend to verify and credit wallet
  const verifyPaymentFlow = async (verificationParams) => {
    try {
      const response = await verifyPayment(verificationParams);
      if (!response.success) {
        throw new Error(response.message || 'Failed to verify payment');
      }
      // Refresh local state after successful payment
      await refresh();
      return response;
    } catch (error) {
      console.error('Error verifying payment:', error);
      throw error;
    }
  };

  // Pay a merchant via UPI - debits the wallet (no Razorpay, no fee).
  const payUpiFlow = async (paymentParams) => {
    try {
      const response = await payUpi(paymentParams);
      if (!response.success) {
        throw new Error(response.message || 'Failed to process payment');
      }
      // Refresh local state so the debited balance shows everywhere.
      await refresh();
      return response;
    } catch (error) {
      console.error('Error processing UPI payment:', error.status, error.message);
      throw error;
    }
  };

  // Add funds (wallet top-up) - same Razorpay Checkout flow as PaymentScreen.
  // The backend computes FX and the INR credit; the client never sends trusted
  // amounts or rates.
  //
  // If expectedForeignAmountMinor is provided and /initiate returns a different
  // amount than the last quote, returns { needsConfirmation: true, orderData }
  // instead of opening Razorpay, so the screen can ask the user to confirm.
  const addFunds = async ({ amount, currency, expectedForeignAmountMinor }) => {
    const value = Number(amount);
    const currencyCode = String(currency || 'USD').toUpperCase();
    if (!value || value <= 0) {
      throw new Error('Please enter a valid amount');
    }

    try {
      // 1. Ask the backend to create a Razorpay order. FX rate and foreign
      //    amount are computed server-side; never trust client-provided values.
      const orderData = await initiatePaymentFlow({
        type: 'wallet_topup',
        inrAmount: value,
        currency: currencyCode,
        // NOTE: intentionally not sending foreignAmount, fxRate, upiId, or
        // merchantName from the client — backend computes FX and the INR credit
      });

      console.log('Wallet top-up order created:', orderData);

      // If the charge amount differs from the last quote, ask the screen to
      // confirm before opening Razorpay.
      if (
        expectedForeignAmountMinor !== undefined &&
        orderData.amount !== expectedForeignAmountMinor
      ) {
        return {
          needsConfirmation: true,
          orderData,
          quotedAmount: expectedForeignAmountMinor,
          actualAmount: orderData.amount,
        };
      }

      // 2. Open Razorpay Checkout so the user can enter their card details.
      const options = {
        description: 'Add Money to Wallet',
        currency: currencyCode,
        key: orderData.razorpayKeyId,
        amount: orderData.amount, // server-computed foreign-currency minor units
        order_id: orderData.orderId,
        name: 'PRAJWAL WALLET',
        prefill: {
          email: 'tourist@prajwal.app',
          contact: '9999999999',
          name: 'Tourist',
        },
        theme: { color: '#FFB800' },
      };

      const paymentData = await RazorpayCheckout.open(options);
      console.log('Wallet top-up payment success:', paymentData);

      // 3. Verify with the backend and credit the wallet.
      //    verifyPaymentFlow also calls refresh() so the balance updates.
      const verification = await verifyPaymentFlow({
        razorpayPaymentId: paymentData.razorpay_payment_id,
        razorpayOrderId: paymentData.razorpay_order_id,
        razorpaySignature: paymentData.razorpay_signature,
        transactionId: orderData.transactionId,
      });

      console.log('Wallet top-up verified and credited:', verification);
      return verification;
    } catch (error) {
      console.error('Error adding funds:', error.status, error.message);
      throw error;
    }
  };

  // Deduct balance for payment - handled by verifyPaymentFlow after payment
  const deductBalance = async (amount, merchantName, foreignAmount, currency) => {
    const value = Number(amount);
    if (!value || value <= 0) return false;

    // This is now handled by the verifyPaymentFlow after successful payment
    // The backend credits the wallet there
    return true;
  };

  return (
    <AppContext.Provider
      value={{
        balance,
        transactions,
        loading,
        addFunds,
        deductBalance,
        initiatePayment: initiatePaymentFlow,
        verifyPayment: verifyPaymentFlow,
        payUpi: payUpiFlow,
        getQuote,
        refresh
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (context === null) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
};

export default AppContext;
