const express = require('express');
const { requireAuth } = require('../config/authMiddleware');
const { getFullProfile, updateAvatar } = require('../models/userModel');

const router = express.Router();

router.get('/', requireAuth, async (req, res) => {
  try {
    const profile = await getFullProfile(req.user.userId);
    if (!profile) return res.status(404).json({ error: 'Profile not found' });
    return res.json({ profile });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

router.patch('/avatar', requireAuth, async (req, res) => {
  try {
    const profile = await updateAvatar(req.user.userId, req.body.avatar);
    return res.json({ profile });
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message || 'Failed to update avatar' });
  }
});

module.exports = router;
