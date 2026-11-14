import express from 'express';
import crypto from 'crypto';
import { createOrder, verifyPayment, fetchOrder, fetchPayment } from '../services/razorpay.js';
import { PAYOUT_PROVIDER, validateVpa, payToVpa } from '../services/payout.js';
import { saveTransaction, updateTransaction, getTransactionsByUserId, creditWalletForPayment, db, getUser, updateUser } from '../services/firebase.js';
import { buildQuoteData, MAX_TOPUP_AMOUNT, MINIMUM_TOPUP_AMOUNT } from '../services/fx.js';
import { FieldValue } from 'firebase-admin/firestore';
const router = express.Router();

// Function to generate transaction ID
function generateTransactionId() {
  return `txn_${Math.random().toString(36).substr(2, 9)}${Date.now()}`;
}

// Server-side createdAt parser: handles Firestore Timestamp, JS Date, ISO string, {seconds,nanoseconds}.
const toDateServer = (t) => {
  if (!t) return null;
  if (t.seconds !== undefined && t.nanoseconds !== undefined) {
    return new Date(t.seconds * 1000 + t.nanoseconds / 1000000);
  }
  if (t instanceof Date) return t;
  if (typeof t === 'string') {
    const d = new Date(t);
    return isNaN(d.getTime()) ? null : d;
  }
  return null;
};

// POST /api/payment/initiate
router.post('/initiate', async (req, res) => {
  try {
    const { upiId, merchantName, inrAmount, currency, type } = req.body;
    const userId = req.uid; // From verified token

    const paymentType = String(type || 'merchant').toLowerCase();
    const isWalletTopup = paymentType === 'wallet_topup';

    // Validate required fields
    // NOTE: foreignAmount and fxRate are computed server-side — never trusted from the client
    const missing = [];

    if (isWalletTopup) {
      // Wallet top-up: only inrAmount and currency are required
      if (inrAmount === undefined || inrAmount === null || inrAmount === '') {
        missing.push('inrAmount');
      }
      if (currency === undefined || currency === null || currency === '') {
        missing.push('currency');
      }
    } else {
      // Merchant payment: upiId, merchantName, inrAmount and currency are required
      if (!upiId) missing.push('upiId');
      if (!merchantName) missing.push('merchantName');
      if (!inrAmount) missing.push('inrAmount');
      if (!currency) missing.push('currency');
    }

    if (missing.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Missing required fields: ${missing.join(', ')}`
      });
    }

    const inrAmountNum = Number(inrAmount);
    if (!inrAmountNum || inrAmountNum <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Amount must be a positive number'
      });
    }

    const currencyCode = String(currency).toUpperCase();

    // For wallet top-ups, restrict currency to the supported set
    if (isWalletTopup) {
      const supportedCurrencies = ['USD', 'GBP', 'EUR', 'AED', 'SGD', 'AUD'];
      if (!supportedCurrencies.includes(currencyCode)) {
        return res.status(400).json({
          success: false,
          message: `Unsupported currency: ${currencyCode}`
        });
      }
    }

    // Compute FX server-side — never trust client-provided rate or foreign amount.
    // Uses the same shared function as /quote so preview and charge always match.
    const quoteData = await buildQuoteData(currencyCode, inrAmountNum);
    const fxRate = quoteData.fxRate;
    const foreignAmount = inrAmountNum * fxRate; // foreign currency amount (display)
    const foreignAmountMinor = quoteData.foreignAmountMinor; // integer minor units

    // Generate a receipt ID
    const receiptId = `receipt_${generateTransactionId()}`;

    // Create Razorpay order using server-computed amount and currency
    const order = await createOrder(foreignAmountMinor, currencyCode, receiptId);

    // Create a pending transaction record. All amounts are server-computed and stored;
    // the client must not be trusted for amounts, rates, or order IDs.
    const transactionData = {
      userId,
      type: isWalletTopup ? 'wallet_topup' : 'merchant',
      inrAmount: inrAmountNum,           // what the wallet will be credited (INR)
      currency: currencyCode,
      foreignAmount,                      // foreign currency amount (display)
      foreignAmountMinor,                 // smallest unit charged by Razorpay
      fxRate,                             // server-computed FX rate (with fee)
      razorpayOrderId: order.id,
      status: 'pending',
      createdAt: new Date().toISOString()
    };

    // Merchant payments carry UPI/merchant details; wallet top-ups do not.
    if (!isWalletTopup) {
      transactionData.upiId = upiId;
      transactionData.merchantName = merchantName;
    }

    const transactionId = await saveTransaction(transactionData);

    res.json({
      success: true,
      orderId: order.id,
      razorpayKeyId: process.env.RAZORPAY_KEY_ID,
      amount: foreignAmountMinor,
      currency: currencyCode,
      transactionId: transactionId,
      foreignAmount,
      inrAmount: inrAmountNum,
      fxRate
    });
  } catch (error) {
    console.error('Error initiating payment:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to initiate payment'
    });
  }
});

// POST /api/payment/quote
// Preview the FX and fee for a wallet top-up without creating a Razorpay order.
// Uses the same shared calculation as /initiate so the preview can never differ
// from the actual charge.
// Auth required: uid comes from req.uid (verified ID token).
// Body: { currency, inrAmount }
// Returns { currency, inrAmount, fxRate, foreignAmountMinor, foreignAmountDisplay, breakdown, expiresAt, minimumAmount }.
router.post('/quote', async (req, res) => {
  try {
    const { currency, inrAmount } = req.body;

    // Validate required fields
    const missing = [];
    if (inrAmount === undefined || inrAmount === null || inrAmount === '') {
      missing.push('inrAmount');
    }
    if (currency === undefined || currency === null || currency === '') {
      missing.push('currency');
    }

    if (missing.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Missing required fields: ${missing.join(', ')}`
      });
    }

    const inrAmountNum = Number(inrAmount);
    if (!Number.isFinite(inrAmountNum) || inrAmountNum <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Amount must be a positive number'
      });
    }

    if (inrAmountNum > MAX_TOPUP_AMOUNT) {
      return res.status(400).json({
        success: false,
        message: `inrAmount exceeds maximum of ₹${MAX_TOPUP_AMOUNT.toLocaleString()}`
      });
    }

    if (inrAmountNum < MINIMUM_TOPUP_AMOUNT) {
      return res.status(400).json({
        success: false,
        message: `inrAmount below minimum of ₹${MINIMUM_TOPUP_AMOUNT}`
      });
    }

    const currencyCode = String(currency).toUpperCase();
    const supportedCurrencies = ['USD', 'GBP', 'EUR', 'AED', 'SGD', 'AUD'];
    if (!supportedCurrencies.includes(currencyCode)) {
      return res.status(400).json({
        success: false,
        message: `Unsupported currency: ${currencyCode}`
      });
    }

    const quote = await buildQuoteData(currencyCode, inrAmountNum);

    return res.json({
      success: true,
      ...quote
    });
  } catch (error) {
    console.error('Error quoting payment:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to compute quote'
    });
  }
});

// POST /api/payment/verify
router.post('/verify', async (req, res) => {
  try {
    const { razorpayPaymentId, razorpayOrderId, razorpaySignature, transactionId } = req.body;
    const userId = req.uid; // From verified token

    // Validate required fields
    if (!razorpayPaymentId || !razorpayOrderId || !razorpaySignature || !transactionId) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields'
      });
    }

    // Verify Razorpay signature
    const isValid = verifyPayment(razorpayPaymentId, razorpayOrderId, razorpaySignature);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid signature'
      });
    }

    // Load the pending transaction — 404 if it doesn't exist
    const txRef = db.collection('Transactions').doc(transactionId);
    const txSnap = await txRef.get();
    if (!txSnap.exists) {
      return res.status(404).json({
        success: false,
        message: 'Transaction not found'
      });
    }
    const txData = txSnap.data();

    // Fetch order from Razorpay to verify amount, currency, and ownership
    const order = await fetchOrder(razorpayOrderId);
    if (!order) {
      return res.status(400).json({
        success: false,
        message: 'Order not found on Razorpay'
      });
    }

    // Verify order is paid
    if (order.status !== 'paid') {
      return res.status(400).json({
        success: false,
        message: 'Order not paid'
      });
    }

    // Verify order ID matches the stored Razorpay order ID (prevent order substitution)
    if (order.id !== txData.razorpayOrderId) {
      return res.status(400).json({
        success: false,
        message: 'Order ID mismatch'
      });
    }

    // Verify order currency matches the stored currency
    if (order.currency !== txData.currency) {
      return res.status(400).json({
        success: false,
        message: 'Order currency mismatch'
      });
    }

    // Verify order amount (smallest unit) matches the stored foreignAmountMinor
    if (order.amount !== txData.foreignAmountMinor) {
      return res.status(400).json({
        success: false,
        message: 'Order amount mismatch'
      });
    }

    // Credit wallet using the stored inrAmount — never order.amount / 100
    const result = await creditWalletForPayment(userId, transactionId, {
      razorpayPaymentId,
      razorpayOrderId,
      razorpaySignature,
      status: 'success',
      updatedAt: new Date().toISOString(),
      email: req.email // For bootstrapping user profile if missing
    });

    if (!result.success) {
      if (result.notFound) {
        return res.status(404).json({
          success: false,
          message: 'Transaction not found'
        });
      }
      return res.status(400).json({
        success: false,
        message: result.message || 'Failed to credit wallet'
      });
    }

    // Fetch the Razorpay payment to capture card details (network + last4 only).
    // Never store or return a full card number.
    let cardNetwork = null;
    let cardLast4 = null;
    try {
      const payment = await fetchPayment(razorpayPaymentId);
      if (payment && payment.card) {
        cardNetwork = payment.card.network || null;
        cardLast4 = payment.card.last4 || null;
      }
    } catch (fetchError) {
      console.error('Error fetching Razorpay payment details:', fetchError.message);
    }

    // Persist card details on the wallet_topup transaction and the user profile.
    if (txData.type === 'wallet_topup' && (cardNetwork || cardLast4)) {
      await txRef.update({
        cardNetwork,
        cardLast4,
        updatedAt: new Date().toISOString()
      });
      try {
        const userDoc = await getUser(userId);
        if (userDoc) {
          await updateUser(userId, {
            lastTopupCard: {
              network: cardNetwork,
              last4: cardLast4
            }
          });
        }
      } catch (userError) {
        console.error('Error storing last top-up card on user profile:', userError.message);
      }
    }

    const card = cardNetwork && cardLast4
      ? { network: cardNetwork, last4: cardLast4 }
      : null;

    res.json({
      success: true,
      message: 'Payment verified and wallet credited',
      transactionId: transactionId,
      status: 'success',
      newBalance: result.newBalance,
      creditedInr: result.creditedInr,
      foreignAmount: result.foreignAmount,
      currency: result.currency,
      card
    });
  } catch (error) {
    console.error('Error verifying payment:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to verify payment'
    });
  }
});

// POST /api/payment/pay-upi
// Debits the wallet and pays a merchant via UPI (no Razorpay, no fee).
// Auth required: uid comes from req.uid (verified ID token).
// Body: { upiId, merchantName, amountInr, idempotencyKey }
router.post('/pay-upi', async (req, res) => {
  try {
    const { upiId, merchantName, amountInr, idempotencyKey } = req.body;
    const userId = req.uid;

    // Validate UPI ID (VPA pattern: name@handle)
    const vpaPattern = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z][a-zA-Z0-9.\-_]{1,256}$/;
    if (!upiId || !vpaPattern.test(String(upiId))) {
      return res.status(400).json({
        success: false,
        message: 'Invalid UPI ID (expected name@handle)'
      });
    }

    // Validate merchant name
    const merchantNameTrimmed = String(merchantName || '').trim();
    if (!merchantNameTrimmed) {
      return res.status(400).json({
        success: false,
        message: 'merchantName is required'
      });
    }

    // Validate amount: finite number > 0 with a sensible max
    const amountNum = Number(amountInr);
    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      return res.status(400).json({
        success: false,
        message: 'amountInr must be a positive number'
      });
    }
    const MAX_UPI_AMOUNT = 200000; // sensible per-transaction cap (₹2 lakh)
    if (amountNum > MAX_UPI_AMOUNT) {
      return res.status(400).json({
        success: false,
        message: `amountInr exceeds maximum of ₹${MAX_UPI_AMOUNT.toLocaleString()}`
      });
    }

    // Validate idempotency key
    const idempotencyKeyTrimmed = String(idempotencyKey || '').trim();
    if (!idempotencyKeyTrimmed) {
      return res.status(400).json({
        success: false,
        message: 'idempotencyKey is required'
      });
    }

    // Idempotency: if a transaction with the same userId + idempotencyKey
    // already exists, return its result instead of paying again.
    const idemSnap = await db.collection('Transactions')
      .where('userId', '==', userId)
      .where('idempotencyKey', '==', idempotencyKeyTrimmed)
      .get();
    if (!idemSnap.empty) {
      const existing = idemSnap.docs[0].data();
      let method = null;
      try {
        const userDoc = await getUser(userId);
        if (userDoc && userDoc.lastTopupCard) {
          method = userDoc.lastTopupCard;
        }
      } catch (methodError) {
        console.error('Error reading last top-up card:', methodError.message);
      }
      return res.json({
        success: existing.status === 'success',
        transactionId: idemSnap.docs[0].id,
        status: existing.status,
        amountInr: existing.inrAmount,
        merchantName: existing.merchantName,
        reference: existing.payoutReference || null,
        method,
        message:
          existing.status === 'success'
            ? 'Payment already processed'
            : existing.status === 'failed'
              ? 'Previous payment failed'
              : 'Payment already in progress'
      });
    }

    // Validate the VPA BEFORE debiting the wallet. An invalid VPA must
    // never result in a wallet debit.
    let vpaValidation;
    try {
      vpaValidation = await validateVpa(String(upiId));
    } catch (validationError) {
      console.error('VPA validation error:', validationError.message);
      return res.status(400).json({
        success: false,
        message: 'VPA validation failed. Please check the UPI ID.',
      });
    }
    if (!vpaValidation.valid) {
      return res.status(400).json({
        success: false,
        message: `Invalid UPI ID: ${String(upiId)} is not a valid VPA.`,
      });
    }

    // ONE Firestore transaction: read user, reject if insufficient balance,
    // debit walletBalance, and create a pending merchant transaction doc.
    const userRef = db.collection('users').doc(userId);
    const txRef = db.collection('Transactions').doc();

    let newBalance;
    await db.runTransaction(async (transaction) => {
      const userSnap = await transaction.get(userRef);
      if (!userSnap.exists) {
        throw new Error('User not found');
      }

      const currentBalance = Number(userSnap.data().walletBalance) || 0;
      if (currentBalance < amountNum) {
        throw new Error('Insufficient balance');
      }

      newBalance = currentBalance - amountNum;

      // Debit the wallet
      transaction.set(
        userRef,
        {
          walletBalance: newBalance,
          updatedAt: FieldValue.serverTimestamp()
        },
        { merge: true }
      );

      // Create pending merchant transaction
      const now = new Date().toISOString();
      transaction.set(txRef, {
        userId,
        type: 'merchant',
        upiId: String(upiId),
        merchantName: merchantNameTrimmed,
        inrAmount: amountNum,
        status: 'pending',
        provider: 'simulated',
        idempotencyKey: idempotencyKeyTrimmed,
        createdAt: now,
        updatedAt: now
      });
    });

    // Process the payout via the provider (validate-then-process already done
    // inside payToVpa; we pre-validated above to avoid debiting on an invalid VPA).
    let payoutResult;
    try {
      payoutResult = await payToVpa({
        vpa: String(upiId),
        amountInr: amountNum,
        referenceId: txRef.id,
      });
    } catch (payoutError) {
      console.error('Payout process error:', payoutError.message);
      // Refund the wallet and mark the transaction failed.
      await db.runTransaction(async (transaction) => {
        const userSnap = await transaction.get(userRef);
        const currentBalance = Number(userSnap.data().walletBalance) || 0;
        transaction.set(
          userRef,
          {
            walletBalance: currentBalance + amountNum,
            updatedAt: FieldValue.serverTimestamp()
          },
          { merge: true }
        );
        transaction.update(txRef, {
          status: 'failed',
          payoutError: payoutError.message || 'Payout process failed',
          updatedAt: new Date().toISOString()
        });
      });
      return res.status(400).json({
        success: false,
        message: 'Payout failed. Wallet refunded.',
        transactionId: txRef.id,
        status: 'failed',
        amountInr: amountNum,
        merchantName: merchantNameTrimmed
      });
    }

    if (payoutResult.status === 'success') {
      // Mark the transaction successful with the provider reference.
      await txRef.update({
        status: 'success',
        payoutReference: payoutResult.reference,
        updatedAt: new Date().toISOString()
      });

      // Include the last top-up card (network + last4 only) for method display.
      let method = null;
      try {
        const userDoc = await getUser(userId);
        if (userDoc && userDoc.lastTopupCard) {
          method = userDoc.lastTopupCard;
        }
      } catch (methodError) {
        console.error('Error reading last top-up card:', methodError.message);
      }

      return res.json({
        success: true,
        newBalance,
        amountInr: amountNum,
        merchantName: merchantNameTrimmed,
        reference: payoutResult.reference,
        transactionId: txRef.id,
        status: 'success',
        method
      });
    }

    if (payoutResult.status === 'failed') {
      // Refund the wallet and mark the transaction failed.
      await db.runTransaction(async (transaction) => {
        const userSnap = await transaction.get(userRef);
        const currentBalance = Number(userSnap.data().walletBalance) || 0;
        transaction.set(
          userRef,
          {
            walletBalance: currentBalance + amountNum,
            updatedAt: FieldValue.serverTimestamp()
          },
          { merge: true }
        );
        transaction.update(txRef, {
          status: 'failed',
          payoutReference: payoutResult.reference,
          payoutError: 'Payout failed',
          updatedAt: new Date().toISOString()
        });
      });
      return res.status(400).json({
        success: false,
        message: 'Payout failed. Wallet refunded.',
        transactionId: txRef.id,
        status: 'failed',
        amountInr: amountNum,
        merchantName: merchantNameTrimmed,
        reference: payoutResult.reference
      });
    }

    // processing: wallet stays debited, transaction marked 'processing'.
    // Client can poll GET /api/payment/status/:id for the final outcome.
    await txRef.update({
      status: 'processing',
      payoutReference: payoutResult.reference,
      updatedAt: new Date().toISOString()
    });

    return res.status(202).json({
      success: false,
      message: 'Payout is being processed. Wallet debited.',
      transactionId: txRef.id,
      status: 'processing',
      amountInr: amountNum,
      merchantName: merchantNameTrimmed,
      reference: payoutResult.reference
    });
  } catch (error) {
    console.error('Error in pay-upi:', error);
    if (error.message === 'Insufficient balance') {
      return res.status(400).json({
        success: false,
        message: 'Insufficient balance, add money'
      });
    }
    if (error.message === 'User not found') {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    return res.status(500).json({
      success: false,
      message: 'Failed to process payment'
    });
  }
});

// GET /api/payment/status/:id
// Poll the payout provider's transfer-status API. Owner-only via req.uid.
// Never marks success on a pending response — status reflects the provider.
router.get('/status/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.uid;

    // Verify ownership: the transaction must belong to the requesting user.
    const txSnap = await db.collection('Transactions').doc(id).get();
    if (!txSnap.exists) {
      return res.status(404).json({
        success: false,
        message: 'Transaction not found'
      });
    }
    const txData = txSnap.data();
    if (txData.userId !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden'
      });
    }

    // Poll the provider for the latest status.
    let providerStatus;
    if (PAYOUT_PROVIDER === 'cashfree') {
      providerStatus = await getTransferStatus(txData.payoutReference || id);
    } else {
      providerStatus = { status: txData.status || 'success' };
    }

    return res.json({
      success: true,
      transactionId: id,
      status: providerStatus.status,
      reference: providerStatus.cfTransferId || txData.payoutReference || null,
      rawStatus: providerStatus.rawStatus || null,
      message:
        providerStatus.status === 'success'
          ? 'Payment completed'
          : providerStatus.status === 'failed'
            ? 'Payment failed'
            : providerStatus.status === 'processing'
              ? 'Payment is being processed'
              : 'Payment status unknown'
    });
  } catch (error) {
    console.error('Error fetching payment status:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch payment status'
    });
  }
});

// GET /api/payment/history
router.get('/history', async (req, res) => {
  try {
    const userId = req.uid; // From verified token

    // Get transactions from Firebase service
    const transactions = await getTransactionsByUserId(userId);

    // Return last 20 transactions ordered by timestamp desc
    const sortedTransactions = transactions
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 20);

    res.json({
      success: true,
      transactions: sortedTransactions
    });
  } catch (error) {
    console.error('Error fetching payment history:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch payment history'
    });
  }
});

// GET /api/payment/stats
// Auth required: uid comes from req.uid (verified ID token).
// Aggregates the user's successful merchant payments into integer paise to avoid
// floating-point drift, and derives home currency from the most recent successful
// wallet top-up. Legacy docs without a type are treated conservatively (excluded).
router.get('/stats', async (req, res) => {
  try {
    const userId = req.uid; // From verified token only

    const transactions = await getTransactionsByUserId(userId);
    const now = new Date();

    let totalPayments = 0;
    let spentInrPaise = 0; // integer paise, avoids float drift
    let firstPaymentAt = null; // earliest successful merchant payment
    const upiIds = new Set(); // distinct merchant UPI IDs paid
    let mostRecentTopup = null; // { createdAt: Date, currency }

    for (const tx of transactions) {
      const type = tx.type;
      const status = tx.status;
      const createdAt = toDateServer(tx.createdAt);

      // homeCurrency: currency of the user's most recent successful wallet_topup.
      if (type === 'wallet_topup' && status === 'success' && createdAt) {
        if (!mostRecentTopup || createdAt > mostRecentTopup.createdAt) {
          mostRecentTopup = { createdAt, currency: tx.currency };
        }
      }

      // Count only successful merchant payments as payments.
      // Legacy docs without type (or non-merchant types) are excluded conservatively.
      if (type === 'merchant' && status === 'success') {
        totalPayments++;
        const inrAmount = Number(tx.inrAmount) || 0;
        spentInrPaise += Math.round(inrAmount * 100);
        if (tx.upiId) upiIds.add(String(tx.upiId));
        if (createdAt && (!firstPaymentAt || createdAt < firstPaymentAt)) {
          firstPaymentAt = createdAt;
        }
      }
    }

    const homeCurrency = mostRecentTopup ? mostRecentTopup.currency : null;
    const spentInr = spentInrPaise / 100;

    // Calendar days from firstPaymentAt to now (inclusive), minimum 1.
    let calendarDays = 1;
    if (firstPaymentAt) {
      const start = new Date(firstPaymentAt.getFullYear(), firstPaymentAt.getMonth(), firstPaymentAt.getDate());
      const end = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      calendarDays = Math.floor((end - start) / (1000 * 60 * 60 * 24)) + 1;
      if (calendarDays < 1) calendarDays = 1;
    }

    const avgDailySpendInr = spentInrPaise / Math.max(1, calendarDays) / 100;

    res.json({
      success: true,
      stats: {
        totalPayments,
        spentInr,
        spentInrPaise,
        avgDailySpendInr,
        firstPaymentAt: firstPaymentAt ? firstPaymentAt.toISOString() : null,
        homeCurrency,
        merchantsPaid: upiIds.size,
        calendarDays,
      },
    });
  } catch (error) {
    console.error('Error fetching payment stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch payment stats'
    });
  }
});

export default router;

