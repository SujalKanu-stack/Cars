const express = require('express');
const { requireAuth, optionalAuth } = require('../config/authMiddleware');
const {
  getGarageForUser,
  buyCar,
  selectCar,
  updateCarColor,
  updateCarWheels,
  upgradeCarStat
} = require('../models/garageModel');

const router = express.Router();

router.get('/', optionalAuth, async (req, res) => {
  try {
    const data = await getGarageForUser(req.user?.userId || null);
    return res.json(data);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to load car showroom' });
  }
});

router.post('/buy', requireAuth, async (req, res) => {
  try {
    const data = await buyCar(req.user.userId, req.body.carId);
    return res.json(data);
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message || 'Purchase failed' });
  }
});

router.post('/select', requireAuth, async (req, res) => {
  try {
    const data = await selectCar(req.user.userId, req.body.carId);
    return res.json(data);
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message || 'Select failed' });
  }
});

router.post('/color', requireAuth, async (req, res) => {
  try {
    const data = await updateCarColor(req.user.userId, req.body.carId, req.body.color);
    return res.json(data);
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message || 'Color update failed' });
  }
});

router.post('/wheels', requireAuth, async (req, res) => {
  try {
    const data = await updateCarWheels(
      req.user.userId,
      req.body.carId,
      req.body.wheelStyle,
      req.body.caliperColor
    );
    return res.json(data);
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message || 'Wheel customization failed' });
  }
});

router.post('/upgrade', requireAuth, async (req, res) => {
  try {
    const data = await upgradeCarStat(req.user.userId, req.body.carId, req.body.stat);
    return res.json(data);
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message || 'Upgrade failed' });
  }
});

module.exports = router;
