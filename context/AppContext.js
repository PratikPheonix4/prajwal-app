import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  doc, collection, query, where, onSnapshot,
  writeBatch, increment, serverTimestamp
} from 'firebase/firestore';
import { db } from '../src/config/firebase';
import { useAuth } from '../src/context/AuthContext';
import { sortTransactions } from '../src/utils/transactions';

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

  /* Atomic: balance change + transaction record in one batch. Returns true/false. */
  const writeTransaction = async (balanceChange, txData) => {
    if (!user?.uid) return false;
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', user.uid), {
        walletBalance: increment(balanceChange),
      });
      batch.set(doc(collection(db, 'Transactions')), {
        userId: user.uid,
        ...txData,
        createdAt: serverTimestamp(),
        status: 'success',
      });
      await batch.commit();
      return true;
    } catch (error) {
      console.error('Transaction failed:', error);
      return false;
    }
  };

  const addFunds = async (amount) => {
    const value = Number(amount);
    if (!value || value <= 0) return false;
    return writeTransaction(value, {
      type: 'topup',
      inrAmount: value,
      merchantName: 'Wallet Top-up',
      foreignAmount: 0,
      currency: 'INR',
    });
  };

  const deductBalance = async (amount, merchantName, foreignAmount, currency) => {
    const value = Number(amount);
    if (!value || value <= 0) return false;
    return writeTransaction(-value, {
      type: 'payment',
      inrAmount: value,
      merchantName: merchantName || 'Payment',
      foreignAmount: foreignAmount ?? 0,
      currency: currency || 'INR',
    });
  };

  return (
    <AppContext.Provider
      value={{ balance, transactions, loading, addFunds, deductBalance }}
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
