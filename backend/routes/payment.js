import express from 'express';
import crypto from 'crypto';
import { createOrder, verifyPayment } from '../services/razorpay.js';
import { saveTransaction, updateTransaction, getTransactionsByUserId } from '../services/firebase.js';
const router = express.Router();

// Function to generate transaction ID
function generateTransactionId() {
  return `txn_${Math.random().toString(36).substr(2, 9)}${Date.now()}`;
}

// POST /api/payment/initiate
router.post('/initiate', async (req, res) => {
  try {
    const { upiId, merchantName, inrAmount, currency, foreignAmount, userId } = req.body;

    // Validate required fields
    if (!upiId || !merchantName || !inrAmount || !currency || !foreignAmount || !userId) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields'
      });
    }

    // Validate amounts are positive numbers
    if (inrAmount <= 0 || foreignAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Amounts must be positive numbers'
      });
    }

    // Convert foreign amount to the smallest unit of the currency (e.g., for USD, cents)
    // We need to know the smallest unit for each currency. For simplicity, we assume 2 decimal places for all.
    // In reality, some currencies have different decimal places (e.g., JPY has 0).
    // We'll assume 2 decimal places for the currencies we support: USD, GBP, EUR, AED, SGD, AUD.
    const amountInSmallestUnit = Math.round(foreignAmount * 100); // assuming 2 decimal places

    // Generate a receipt ID
    const receiptId = `receipt_${generateTransactionId()}`;

    // Create Razorpay order using the service
    const order = await createOrder(amountInSmallestUnit, currency.toUpperCase(), receiptId);

    // Create a transaction record in Firebase (pending)
    const transactionData = {
      userId,
      upiId,
      merchantName,
      inrAmount,
      currency,
      foreignAmount,
      razorpayOrderId: order.id,
      status: 'pending',
      createdAt: new Date().toISOString()
    };

    const transactionId = await saveTransaction(transactionData);

    res.json({
      success: true,
      orderId: order.id,
      razorpayKeyId: process.env.RAZORPAY_KEY_ID,
      amount: amountInSmallestUnit,
      currency: currency.toUpperCase(),
      transactionId: transactionId
    });
  } catch (error) {
    console.error('Error initiating payment:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to initiate payment'
    });
  }
});

// POST /api/payment/verify
router.post('/verify', async (req, res) => {
  try {
    const { razorpayPaymentId, razorpayOrderId, razorpaySignature, transactionId } = req.body;

    // Validate required fields
    if (!razorpayPaymentId || !razorpayOrderId || !razorpaySignature || !transactionId) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields'
      });
    }

    // Verify Razorpay signature using the service
    const isValid = verifyPayment(razorpayPaymentId, razorpayOrderId, razorpaySignature);

    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid signature'
      });
    }

    // If signature is valid, update transaction to success
    await updateTransaction(transactionId, {
      status: 'success',
      razorpayPaymentId,
      updatedAt: new Date().toISOString()
    });

    // Log successful payment to Firebase (could be a separate collection, but we'll just update the transaction)
    // We already updated the transaction.

    res.json({
      success: true,
      message: 'Payment verified',
      transactionId: transactionId,
      status: 'success'
    });
  } catch (error) {
    console.error('Error verifying payment:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to verify payment'
    });
  }
});

// GET /api/payment/history/:userId
router.get('/history/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'User ID is required'
      });
    }

    // Get transactions from Firebase service
    const transactions = await getTransactionsByUserId(userId); // We need to create this function in firebase.js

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

export default router;
