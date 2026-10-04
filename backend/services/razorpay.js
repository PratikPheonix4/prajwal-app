import Razorpay from 'razorpay';
import crypto from 'crypto';

const razorpay = new Razorpay({
  key_id: 'rzp_test_TMcYCmySHhciWc',
  key_secret: 'T4pAo7ec74Q9Kky2CaWrSNeh',
});

console.log('Razorpay initialized successfully');

export const createOrder = async (amount, currency, receipt) => {
  const options = {
    amount: Math.round(amount * 100),
    currency: currency,
    receipt: receipt,
  };
  return await razorpay.orders.create(options);
};

export const verifyPayment = (paymentId, orderId, signature) => {
  const body = orderId + '|' + paymentId;
  const expectedSignature = crypto
    .createHmac('sha256', 'T4pAo7ec74Q9Kky2CaWrSNeh')
    .update(body.toString())
    .digest('hex');
  return expectedSignature === signature;
};

export default razorpay;