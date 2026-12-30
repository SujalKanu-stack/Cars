const { query } = require('../config/db');

async function getLeaderboard(period = 'global', limit = 25) {
  const safeLimit = Math.min(Math.max(1, parseInt(limit, 10) || 25), 100);

  if (period === 'daily' || period === 'weekly') {
    const interval = period === 'daily' ? '1 day' : '7 days';
    const res = await query(
      `SELECT
         u.id AS user_id,
         u.username,
         p.avatar,
         p.level,
         p.selected_car_id,
         c.balance AS total_coins,
         COALESCE(MAX(r.score), 0)::int AS highest_score,
         MIN(CASE WHEN r.won AND r.finish_time_ms IS NOT NULL THEN r.finish_time_ms END)::int AS best_time_ms,
         COALESCE(SUM(CASE WHEN r.won THEN 1 ELSE 0 END), 0)::int AS total_wins
       FROM race_history r
       JOIN users u ON u.id = r.user_id
       JOIN player_profiles p ON p.user_id = u.id
       JOIN coins c ON c.user_id = u.id
       WHERE r.created_at >= NOW() - $1::interval
       GROUP BY u.id, u.username, p.avatar, p.level, p.selected_car_id, c.balance
       ORDER BY highest_score DESC, total_wins DESC, best_time_ms ASC NULLS LAST
       LIMIT $2`,
      [interval, safeLimit]
    );
    return res.rows.map((row, idx) => ({ rank: idx + 1, ...row }));
  }

  // Global all-time leaderboard
  const res = await query(
    `SELECT
       u.id AS user_id,
       u.username,
       p.avatar,
       p.level,
       p.selected_car_id,
       c.balance AS total_coins,
       l.highest_score,
       l.best_time_ms,
       l.total_wins
     FROM leaderboards l
     JOIN users u ON u.id = l.user_id
     JOIN player_profiles p ON p.user_id = u.id
     JOIN coins c ON c.user_id = u.id
     ORDER BY l.highest_score DESC, l.total_wins DESC, l.best_time_ms ASC NULLS LAST
     LIMIT $1`,
    [safeLimit]
  );

  return res.rows.map((row, idx) => ({ rank: idx + 1, ...row }));
}

module.exports = {
  getLeaderboard
};
