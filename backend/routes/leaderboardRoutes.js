const express = require('express');
const { getLeaderboard } = require('../models/leaderboardModel');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const period = ['daily', 'weekly', 'global'].includes(req.query.period)
      ? req.query.period
      : 'global';
    const entries = await getLeaderboard(period, req.query.limit);
    return res.json({ period, entries });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to load leaderboard' });
  }
});

module.exports = router;
