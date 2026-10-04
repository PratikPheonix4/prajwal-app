import express from 'express';
import { saveUser, getUser, updateUser } from '../services/firebase.js';

const router = express.Router();

// POST /api/user/create
router.post('/create', async (req, res) => {
  try {
    const { userId, name, email, country, phone } = req.body;

    // Validate required fields
    if (!userId || !name || !email) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: userId, name, email are required'
      });
    }

    // Create user document in Firebase
    const userData = {
      userId,
      name,
      email,
      country: country || '',
      phone: phone || '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const userIdFromDb = await saveUser(userData);

    res.json({
      success: true,
      userId: userIdFromDb,
      message: 'User created successfully'
    });
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create user'
    });
  }
});

// GET /api/user/:userId
router.get('/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'User ID is required'
      });
    }

    const user = await getUser(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      user: user
    });
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user'
    });
  }
});

// PUT /api/user/:userId
router.put('/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { name, email, country, phone } = req.body;

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'User ID is required'
      });
    }

    // Prepare update data
    const updateData = {};
    if (name !== undefined) updateData.name = name;
    if (email !== undefined) updateData.email = email;
    if (country !== undefined) updateData.country = country;
    if (phone !== undefined) updateData.phone = phone;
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
