import express from 'express';
import { getUser, updateUser, getOrCreateUser, db } from '../services/firebase.js';

const router = express.Router();

// Allowed fields for create/update (whitelist)
const ALLOWED_USER_FIELDS = ['name', 'email', 'country', 'phone'];
const FORBIDDEN_USER_FIELDS = ['walletBalance', 'role', 'createdAt', 'updatedAt', 'userId', 'uid', 'kycStatus'];

// POST /api/user/create - Create user document after Firebase Auth registration
// This endpoint requires auth (user must have just registered and have a token)
router.post('/create', async (req, res) => {
  try {
    const { name, country, phone } = req.body;
    const userId = req.uid; // From verified token
    const email = req.email; // From verified token (authoritative source)

    // Validate required fields
    if (!name) {
      return res.status(400).json({
        success: false,
        message: 'Missing required field: name'
      });
    }

    // Reject forbidden fields
    for (const field of FORBIDDEN_USER_FIELDS) {
      if (req.body[field] !== undefined) {
        return res.status(400).json({
          success: false,
          message: `Field '${field}' cannot be set by client`
        });
      }
    }

    // Create user document in Firebase using transaction with merge
    // This prevents overwriting an existing profile and only sets allowed fields
    const now = new Date().toISOString();
    const userData = {
      userId,
      name,
      email,
      country: country || '',
      phone: phone || '',
      walletBalance: 0, // Always 0 server-side for new users
      kycStatus: 'pending',
      createdAt: now,
      updatedAt: now
    };

    // Use transaction to atomically get or create with merge logic
    const userRef = db.collection('users').doc(userId);
    await db.runTransaction(async (transaction) => {
      const userSnap = await transaction.get(userRef);

      if (userSnap.exists) {
        // User exists - merge only whitelisted fields, never touch walletBalance/kycStatus/createdAt
        const allowedUpdates = { name, email, country: country || '', phone: phone || '', updatedAt: now };
        transaction.set(userRef, allowedUpdates, { merge: true });
      } else {
        // New user - create with all fields
        transaction.set(userRef, userData);
      }
    });

    res.json({
      success: true,
      userId: userId,
      message: 'User created/updated successfully'
    });
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create user'
    });
  }
});

// GET /api/user - Get current user profile (bootstrap if missing)
router.get('/', async (req, res) => {
  try {
    const userId = req.uid; // From verified token
    const email = req.email; // From verified token

    // Atomically get or create user profile
    const user = await getOrCreateUser(userId, email);

    res.json({
      success: true,
      user: user
    });
  } catch (error) {
    console.error('Error fetching/creating user:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user'
    });
  }
});

// PUT /api/user - Update current user profile
router.put('/', async (req, res) => {
  try {
    const userId = req.uid; // From verified token

    // Reject forbidden fields
    for (const field of FORBIDDEN_USER_FIELDS) {
      if (req.body[field] !== undefined) {
        return res.status(400).json({
          success: false,
          message: `Field '${field}' cannot be updated by client`
        });
      }
    }

    // Prepare update data (whitelist only)
    const updateData = {};
    for (const field of ALLOWED_USER_FIELDS) {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    }

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid fields to update'
      });
    }

    updateData.updatedAt = new Date().toISOString();

    const updated = await updateUser(userId, updateData);
    if (!updated) {
      return res.status(404).json({
        success: false,
        message: 'User not found or no changes made'
      });
    }

    res.json({
      success: true,
      message: 'User updated successfully'
    });
  } catch (error) {
    console.error('Error updating user:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update user'
    });
  }
});

export default router;
