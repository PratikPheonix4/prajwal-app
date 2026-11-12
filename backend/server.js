import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';

import healthRouter from './routes/health.js';
import paymentRouter from './routes/payment.js';
import ratesRouter from './routes/rates.js';
import userRouter from './routes/user.js';
import { verifyFirebaseToken } from './middleware/auth.js';
import errorHandler from './middleware/errorHandler.js';

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100
});
app.use(limiter);

// Apply Firebase auth middleware to all /api routes except health and rates
app.use('/api', verifyFirebaseToken);

// Routes
app.use('/health', healthRouter);
app.use('/api/payment', paymentRouter);
app.use('/api/rates', ratesRouter);
app.use('/api/user', userRouter);

// Error handler
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`PRAJWAL Backend running on port ${PORT}`);
});

export default app;