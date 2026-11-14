import Razorpay from 'razorpay';
import crypto from 'crypto';

const keyId = process.env.RAZORPAY_KEY_ID;
const keySecret = process.env.RAZORPAY_KEY_SECRET;

if (!keyId || !keySecret) {
  throw new Error('Missing required environment variables: RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET');
}

const razorpay = new Razorpay({
  key_id: keyId,
  key_secret: keySecret,
});

console.log('Razorpay initialized successfully');

export const createOrder = async (amount, currency, receipt) => {
  const options = {
    // `amount` is already in the smallest currency unit (cents/paise), computed server-side
    amount: Math.round(amount),
    currency: currency,
    receipt: receipt,
  };
  return await razorpay.orders.create(options);
};

export const verifyPayment = (paymentId, orderId, signature) => {
  const body = orderId + '|' + paymentId;
  const expectedSignature = crypto
    .createHmac('sha256', keySecret)
    .update(body.toString())
    .digest('hex');
  return expectedSignature === signature;
};

export const fetchOrder = async (orderId) => {
  try {
    return await razorpay.orders.fetch(orderId);
  } catch (error) {
    console.error('Error fetching order from Razorpay:', error);
    return null;
  }
};

export const fetchPayment = async (paymentId) => {
  try {
    return await razorpay.payments.fetch(paymentId);
  } catch (error) {
    console.error('Error fetching payment from Razorpay:', error);
    return null;
  }
};

export default razorpay;
