import express from 'express';
import crypto from 'crypto';
import { FieldValue } from 'firebase-admin/firestore';
import { db, getUser, updateUser } from '../services/firebase.js';

const router = express.Router();

// Fail fast at startup if the KYC hashing secret is missing. Passport
// numbers must never be stored in plaintext; they are stored as an
// HMAC-SHA256 (keyed by KYC_HASH_SECRET, input includes issuing country)
// plus last-4 digits for display/lookup.
const KYC_HASH_SECRET = process.env.KYC_HASH_SECRET;
if (!KYC_HASH_SECRET) {
  throw new Error(
    'KYC_HASH_SECRET environment variable is required for /api/kyc/passport. '
    + 'Set it in backend/.env before starting the server.'
  );
}

// Allowed confirmed-fields keys — anything else is rejected (defense in depth).
const ALLOWED_FIELDS = new Set([
  'surname', 'givenNames', 'nationality', 'passportNumber',
  'dateOfBirth', 'sex', 'expiryDate', 'issuingCountry',
]);

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

// Per-UID rate limit for KYC submissions: 5 per hour per user.
const KYC_WINDOW_MS = 60 * 60 * 1000;
const KYC_MAX = 5;
const kycAttempts = new Map(); // uid -> { count, windowStart }

const kycRateLimiter = (req, res, next) => {
  const uid = req.uid;
  const now = Date.now();
  const entry = kycAttempts.get(uid) || { count: 0, windowStart: now };
  if (now - entry.windowStart > KYC_WINDOW_MS) {
    entry.count = 0;
    entry.windowStart = now;
  }
  entry.count += 1;
  kycAttempts.set(uid, entry);
  if (entry.count > KYC_MAX) {
    const retryAfter = Math.ceil((KYC_WINDOW_MS - (now - entry.windowStart)) / 1000);
    return res.status(429).set('Retry-After', String(Math.max(retryAfter, 1))).json({
      success: false,
      message: 'Too many KYC attempts, please wait before trying again.',
    });
  }
  next();
};

const parseIsoDate = (value) => {
  if (!ISO_DATE.test(value)) return null;
  const d = new Date(value + 'T00:00:00Z');
  if (Number.isNaN(d.getTime())) return null;
  // Reject dates where round-trip formatting differs (e.g. 2024-13-01).
  const parts = value.split('-').map(Number);
  if (d.getUTCFullYear() !== parts[0] || d.getUTCMonth() + 1 !== parts[1] || d.getUTCDate() !== parts[2]) {
    return null;
  }
  return d;
};

const isPastDate = (d) => {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  return d < today;
};

const isFutureDate = (d) => {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  return d > today;
};

router.post('/passport', kycRateLimiter, async (req, res) => {
  try {
    // UID comes ONLY from the verified auth token — never from the body.
    const uid = req.uid;
    if (!uid) {
      return res.status(401).json({ success: false, message: 'Unauthenticated' });
    }

    const body = req.body || {};

    // Reject unknown fields.
    const unknown = Object.keys(body).filter((k) => !ALLOWED_FIELDS.has(k));
    if (unknown.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Unknown fields: ${unknown.join(', ')}`,
      });
    }

    // Validate presence and types of every required field.
    const required = ['surname', 'givenNames', 'nationality', 'passportNumber',
      'dateOfBirth', 'sex', 'expiryDate', 'issuingCountry'];
    const missing = required.filter((k) => body[k] === undefined || body[k] === null || body[k] === '');
    if (missing.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Missing required fields: ${missing.join(', ')}`,
      });
    }

    const { surname, givenNames, nationality, passportNumber, dateOfBirth,
      sex, expiryDate, issuingCountry } = body;

    // String-type enforcement.
    const asString = (v) => typeof v === 'string' ? v : String(v);
    const surnameS = asString(surname).trim();
    const givenNamesS = asString(givenNames).trim();
    const nationalityS = asString(nationality).trim().toUpperCase();
    const passportNumberS = asString(passportNumber).trim();
    const dateOfBirthS = asString(dateOfBirth).trim();
    const sexS = asString(sex).trim().toUpperCase();
    const expiryDateS = asString(expiryDate).trim();
    const issuingCountryS = asString(issuingCountry).trim().toUpperCase();

    // Length / format validation.
    if (surnameS.length < 1 || surnameS.length > 50) {
      return res.status(400).json({ success: false, message: 'surname must be 1-50 characters' });
    }
    if (givenNamesS.length < 1 || givenNamesS.length > 100) {
      return res.status(400).json({ success: false, message: 'givenNames must be 1-100 characters' });
    }
    if (!/^[A-Z]{3}$/.test(nationalityS)) {
      return res.status(400).json({ success: false, message: 'nationality must be a 3-letter country code' });
    }
    if (!/^[A-Z0-9<>]{1,20}$/.test(passportNumberS)) {
      return res.status(400).json({ success: false, message: 'passportNumber must be 1-20 alphanumeric characters' });
    }
    if (!/^[MFX]$/.test(sexS)) {
      return res.status(400).json({ success: false, message: "sex must be 'M', 'F' or 'X'" });
    }
    if (!/^[A-Z]{3}$/.test(issuingCountryS)) {
      return res.status(400).json({ success: false, message: 'issuingCountry must be a 3-letter country code' });
    }

    // Date sanity: valid ISO dates, DOB in the past, expiry in the future.
    const dob = parseIsoDate(dateOfBirthS);
    if (!dob) {
      return res.status(400).json({ success: false, message: 'dateOfBirth must be a valid YYYY-MM-DD date' });
    }
    if (!isPastDate(dob)) {
      return res.status(400).json({ success: false, message: 'dateOfBirth must be in the past' });
    }

    const expiry = parseIsoDate(expiryDateS);
    if (!expiry) {
      return res.status(400).json({ success: false, message: 'expiryDate must be a valid YYYY-MM-DD date' });
    }
    if (!isFutureDate(expiry)) {
      return res.status(400).json({ success: false, message: 'expiryDate must be in the future' });
    }

    // One-way hash of the passport number, keyed by KYC_HASH_SECRET, with
    // issuing country mixed into the input. Never store the full passport
    // number or raw MRZ text anywhere.
    const passportNumberLast4 = passportNumberS.slice(-4).padStart(4, '0');
    const passportNumberHash = crypto
      .createHmac('sha256', KYC_HASH_SECRET)
      .update(passportNumberS + '|' + issuingCountryS)
      .digest('hex');

    const userRef = db.collection('users').doc(uid);
    const userSnap = await userRef.get();
    if (!userSnap.exists) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Persist only safe, derived KYC data under a kyc sub-object on the
    // user's Firestore doc. Clients cannot write Firestore directly.
    //
    // NOTE: kycStatus: 'self_declared' means the passport was scanned and the
    // fields confirmed by the user. Real identity verification will come from
    // the PPI partner's KYC vendor before the flag is upgraded.
    await userRef.update({
      kyc: {
        kycStatus: 'self_declared',
        scannedAt: FieldValue.serverTimestamp(),
        issuingCountry: issuingCountryS,
        nationality: nationalityS,
        passportNumberLast4,
        passportNumberHash,
      },
      updatedAt: new Date().toISOString(),
    });

    // Never log or echo passport data.
    return res.json({
      success: true,
      message: 'KYC passport details recorded',
      kycStatus: 'self_declared',
      passportNumberLast4,
    });
  } catch (error) {
    // Avoid echoing any passport/PII in the error response.
    console.error('KYC passport error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to record KYC passport details',
    });
  }
});

export default router;

