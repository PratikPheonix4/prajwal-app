import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { rateLimit, ipKeyGenerator } from 'express-rate-limit';

import healthRouter from './routes/health.js';
import paymentRouter from './routes/payment.js';
import ratesRouter from './routes/rates.js';
import userRouter from './routes/user.js';
import kycRouter from './routes/kyc.js';
import { verifyFirebaseToken } from './middleware/auth.js';
import errorHandler from './middleware/errorHandler.js';

const app = express();
const PORT = process.env.PORT || 3000;

// Trust proxy so rate limiting keys off the real client IP behind a gateway.
// Local dev: no proxy in front. Railway production: trust exactly one hop.
app.set('trust proxy', process.env.NODE_ENV === 'production' ? 1 : false);

/**
 * Build a 429 handler that always replies JSON with the required message
 * and a Retry-After header (seconds, derived from the limiter window).
 */
const makeRateLimitHandler = (windowMs) => (_req, res) => {
  res.set('Retry-After', String(Math.ceil(windowMs / 1000)));
  res.status(429).json({
    success: false,
    message: 'Too many requests, please wait a moment',
  });
};

// Public routes: per-IP limit.
const PUBLIC_WINDOW_MS = 15 * 60 * 1000;
const publicLimiter = rateLimit({
  windowMs: PUBLIC_WINDOW_MS,
  max: 100,
  handler: makeRateLimitHandler(PUBLIC_WINDOW_MS),
});

// Authenticated /api routes: per-user limit (generous), keyed by req.uid.
const API_WINDOW_MS = 15 * 60 * 1000;
const apiLimiter = rateLimit({
  windowMs: API_WINDOW_MS,
  max: parseInt(process.env.RATE_LIMIT_MAX || '300', 10),
  keyGenerator: (req) => (req.uid ? `uid:${req.uid}` : ipKeyGenerator(req.ip)),
  handler: makeRateLimitHandler(API_WINDOW_MS),
});

// Stricter per-user limit on payment mutation endpoints.
const PAYMENT_WINDOW_MS = 60 * 1000;
const paymentMutationLimiter = rateLimit({
  windowMs: PAYMENT_WINDOW_MS,
  max: 20,
  keyGenerator: (req) => (req.uid ? `uid:${req.uid}` : ipKeyGenerator(req.ip)),
  handler: makeRateLimitHandler(PAYMENT_WINDOW_MS),
});

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// --- Public routes (per-IP), no auth ---
app.use('/health', publicLimiter, healthRouter);
app.use('/api/rates', publicLimiter, ratesRouter);

// --- Authenticated /api routes ---
// Firebase auth attaches req.uid; runs before limiters so req.uid is available.
app.use('/api', verifyFirebaseToken);

// Generous per-user limiter for all authenticated /api routes.
app.use('/api', apiLimiter);

// Stricter per-user limiter on payment mutation endpoints.
app.use('/api/payment/initiate', paymentMutationLimiter);
app.use('/api/payment/pay-upi', paymentMutationLimiter);
app.use('/api/payment/verify', paymentMutationLimiter);

// Routes
app.use('/api/payment', paymentRouter);
app.use('/api/user', userRouter);

// KYC passport endpoint: auth + per-uid rate limiting applied inside the router.
app.use('/api/kyc', kycRouter);

// Error handler
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`PRAJWAL Backend running on port ${PORT}`);
});

export default app;

