const express = require('express');
const { requireAuth } = require('../config/authMiddleware');
const { recordRaceResult } = require('../models/raceModel');
const { MAP_CHALLENGES } = require('../config/carCatalog');

const router = express.Router();

router.get('/challenges', (_req, res) => {
  res.json({ challenges: MAP_CHALLENGES });
});

router.post('/complete', requireAuth, async (req, res) => {
  try {
    const result = await recordRaceResult(req.user.userId, req.body);
    return res.json(result);
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message || 'Failed to save race result' });
  }
});

module.exports = router;
