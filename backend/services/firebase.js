import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

const projectId = process.env.FIREBASE_PROJECT_ID;
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
const privateKey = process.env.FIREBASE_PRIVATE_KEY;

if (!projectId || !clientEmail || !privateKey) {
  throw new Error('Missing required environment variables: FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY');
}

let db;

try {
  initializeApp({
    credential: cert({
      projectId,
      clientEmail,
      privateKey: privateKey.replace(/\\n/g, '\n'),
    })
  });
  db = getFirestore();
  console.log('Firebase initialized successfully');
} catch (error) {
  console.error('Firebase init error:', error.message);
  db = {
    collection: () => ({
      doc: () => ({
        set: () => Promise.resolve(),
        update: () => Promise.resolve(),
        get: () => Promise.resolve({ exists: false, data: () => ({}) }),
      })
    })
  };
}

export async function saveTransaction(transactionData) {
  try {
    const docRef = db.collection('Transactions').doc();
    await docRef.set({
      ...transactionData,
      createdAt: FieldValue.serverTimestamp()
    });
    return docRef.id;
  } catch (error) {
    console.error('Error saving transaction:', error);
    throw error;
  }
}

export async function updateTransaction(transactionId, updateData) {
  try {
    await db.collection('Transactions').doc(transactionId).update({
      ...updateData,
      updatedAt: FieldValue.serverTimestamp()
    });
    return true;
  } catch (error) {
    console.error('Error updating transaction:', error);
    throw error;
  }
}

export async function getTransactionsByUserId(userId) {
  try {
    const snapshot = await db.collection('Transactions')
      .where('userId', '==', userId)
      .orderBy('createdAt', 'desc')
      .get();
    const transactions = [];
    snapshot.forEach(doc => {
      transactions.push({ id: doc.id, ...doc.data() });
    });
    return transactions;
  } catch (error) {
    console.error('Error getting transactions:', error);
    throw error;
  }
}

/**
 * Atomically get or create a user profile.
 * Uses a transaction to prevent race conditions (double creation).
 * Never accepts walletBalance or other sensitive fields from client.
 * @param {string} userId - The user's UID from verified token
 * @param {string} email - The user's email from verified token
 * @returns {Object} The user profile (existing or newly created)
 */
export async function getOrCreateUser(userId, email) {
  try {
    const result = await db.runTransaction(async (transaction) => {
      const userRef = db.collection('users').doc(userId);
      const userSnap = await transaction.get(userRef);

      if (userSnap.exists) {
        return userSnap.data();
      }

      // User doesn't exist - create it with server-side defaults
      const now = new Date().toISOString();
      const userData = {
        userId,
        email,
        name: email?.split('@')[0] || 'User', // Default name from email prefix
        country: '',
        phone: '',
        walletBalance: 0,           // Always 0 server-side
        kycStatus: 'pending',
        createdAt: now,
        updatedAt: now
      };

      transaction.set(userRef, userData);
      return userData;
    });

    return result;
  } catch (error) {
    console.error('Error in getOrCreateUser:', error);
    throw error;
  }
}

export async function creditWalletForPayment(userId, transactionId, paymentData) {
  try {
    const result = await db.runTransaction(async (transaction) => {
      // 1. Get transaction document (READ)
      const txRef = db.collection('Transactions').doc(transactionId);
      const txSnap = await transaction.get(txRef);

      if (!txSnap.exists) {
        return { success: false, message: 'Transaction not found', notFound: true };
      }

      const txData = txSnap.data();

      // Only wallet top-ups credit the wallet here. Merchant payments debit
      // the wallet via /api/payment/pay-upi and must never be credited by
      // this Razorpay verify path.
      if (txData.type !== 'wallet_topup') {
        return {
          success: false,
          message: 'Not a wallet top-up transaction',
        };
      }

      // 2. Verify razorpayOrderId matches (prevent order substitution)
      if (txData.razorpayOrderId !== paymentData.razorpayOrderId) {
        return { success: false, message: 'Order ID mismatch' };
      }

      // 3. Idempotency check: if transaction already has a payment ID, it's been processed
      if (txData.razorpayPaymentId) {
        return {
          success: false,
          message: 'Payment already processed',
          alreadyProcessed: true
        };
      }

      // 4. Verify the transaction belongs to this user
      if (txData.userId !== userId) {
        return { success: false, message: 'Transaction does not belong to user' };
      }

      // 5. Verify transaction is in pending state
      if (txData.status !== 'pending') {
        return {
          success: false,
          message: `Transaction is not in pending state (current: ${txData.status})`
        };
      }

      // 6. Check processedPayments collection for idempotency (READ before WRITE)
      const processedRef = db.collection('processedPayments').doc(paymentData.razorpayPaymentId);
      const processedSnap = await transaction.get(processedRef);

      if (processedSnap.exists) {
        return {
          success: false,
          message: 'Payment already processed (idempotency key)',
          alreadyProcessed: true
        };
      }

      // 7. Credit the stored inrAmount (server-computed at initiate), never Razorpay's amount / 100
      const creditedInr = Number(txData.inrAmount) || 0;

      // 8. Get or create user profile atomically in same transaction (READ)
      const userRef = db.collection('users').doc(userId);
      const userSnap = await transaction.get(userRef);

      const currentBalance = userSnap.exists ? Number(userSnap.data().walletBalance) || 0 : 0;
      const newBalance = currentBalance + creditedInr;

      // 9. Single set with merge for user (WRITE) - handles missing profile
      transaction.set(userRef, {
        walletBalance: newBalance,
        updatedAt: FieldValue.serverTimestamp()
      }, { merge: true });

      // 10. Create processedPayments record (WRITE) - idempotency key
      const now = new Date().toISOString();
      transaction.set(processedRef, {
        userId,
        transactionId,
        amount: creditedInr,
        razorpayPaymentId: paymentData.razorpayPaymentId,
        razorpayOrderId: paymentData.razorpayOrderId,
        createdAt: now
      });

      // 11. Update transaction with payment details (WRITE)
      transaction.update(txRef, {
        ...paymentData,
        inrAmount: creditedInr,
        status: 'success'
      });

      return {
        success: true,
        newBalance,
        creditedInr,
        foreignAmount: txData.foreignAmount,
        currency: txData.currency
      };
    });

    return result;
  } catch (error) {
    console.error('Error crediting wallet:', error);
    throw error;
  }
}

export async function saveUser(userData) {
  try {
    const docRef = db.collection('users').doc(userData.userId);
    await docRef.set({
      ...userData,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
    return userData.userId;
  } catch (error) {
    console.error('Error saving user:', error);
    throw error;
  }
}

export async function getUser(userId) {
  try {
    const docRef = db.collection('users').doc(userId);
    const docSnap = await docRef.get();
    if (docSnap.exists) return docSnap.data();
    return null;
  } catch (error) {
    console.error('Error getting user:', error);
    throw error;
  }
}

export async function updateUser(userId, updateData) {
  try {
    await db.collection('users').doc(userId).update({
      ...updateData,
      updatedAt: new Date().toISOString()
    });
    return true;
  } catch (error) {
    console.error('Error updating user:', error);
    throw error;
  }
}

export { db };
