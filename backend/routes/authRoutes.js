const express = require('express');
const { createUser, authenticateUser, getFullProfile } = require('../models/userModel');
const { signToken, requireAuth } = require('../config/authMiddleware');

const router = express.Router();

router.post('/register', async (req, res) => {
  try {
    const user = await createUser(req.body);
    const token = signToken({ userId: user.id, username: user.username });
    const profile = await getFullProfile(user.id);
    return res.status(201).json({ token, profile });
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message || 'Registration failed' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const user = await authenticateUser(req.body);
    const token = signToken({ userId: user.id, username: user.username });
    const profile = await getFullProfile(user.id);
    return res.json({ token, profile });
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message || 'Login failed' });
  }
});

router.get('/me', requireAuth, async (req, res) => {
  try {
    const profile = await getFullProfile(req.user.userId);
    if (!profile) {
      return res.status(404).json({ error: 'User profile not found' });
    }
    return res.json({ profile });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to load user session' });
  }
});

module.exports = router;
