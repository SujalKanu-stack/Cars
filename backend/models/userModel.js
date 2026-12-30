const bcrypt = require('bcryptjs');
const { pool, query } = require('../config/db');

const STARTER_COINS = 3000;
const STARTER_CAR_ID = 'apex-gtr';

async function createUser({ username, email, password }) {
  const cleanUsername = String(username || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();

  if (cleanUsername.length < 3 || cleanUsername.length > 24) {
    throw Object.assign(new Error('Username must be 3–24 characters'), { status: 400 });
  }
  if (!/^[a-zA-Z0-9_.-]+$/.test(cleanUsername)) {
    throw Object.assign(new Error('Username can only contain letters, numbers, _, ., and -'), { status: 400 });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw Object.assign(new Error('Valid email is required'), { status: 400 });
  }
  if (!password || String(password).length < 6) {
    throw Object.assign(new Error('Password must be at least 6 characters'), { status: 400 });
  }

  const passwordHash = await bcrypt.hash(String(password), 10);
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const userRes = await client.query(
      `INSERT INTO users (username, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, username, email, created_at`,
      [cleanUsername, cleanEmail, passwordHash]
    );
    const user = userRes.rows[0];

    await client.query(
      `INSERT INTO player_profiles (user_id, selected_car_id) VALUES ($1, $2)`,
      [user.id, STARTER_CAR_ID]
    );

    await client.query(
      `INSERT INTO coins (user_id, balance, lifetime_earned) VALUES ($1, $2, $2)`,
      [user.id, STARTER_COINS]
    );

    await client.query(
      `INSERT INTO purchased_cars (user_id, car_id, paint_color) VALUES ($1, $2, $3)`,
      [user.id, STARTER_CAR_ID, '#00d8ff']
    );

    await client.query(
      `INSERT INTO car_upgrades (user_id, car_id) VALUES ($1, $2)`,
      [user.id, STARTER_CAR_ID]
    );

    await client.query(
      `INSERT INTO leaderboards (user_id, highest_score, total_wins) VALUES ($1, 0, 0)`,
      [user.id]
    );

    await client.query('COMMIT');
    return user;
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') {
      throw Object.assign(new Error('Username or email is already registered'), { status: 409 });
    }
    throw err;
  } finally {
    client.release();
  }
}

async function authenticateUser({ identifier, password }) {
  const cleanId = String(identifier || '').trim();
  const res = await query(
    `SELECT id, username, email, password_hash, created_at
     FROM users
     WHERE LOWER(username) = LOWER($1) OR LOWER(email) = LOWER($1)
     LIMIT 1`,
    [cleanId]
  );

  const user = res.rows[0];
  if (!user) {
    throw Object.assign(new Error('Invalid username/email or password'), { status: 401 });
  }

  const matches = await bcrypt.compare(String(password || ''), user.password_hash);
  if (!matches) {
    throw Object.assign(new Error('Invalid username/email or password'), { status: 401 });
  }

  return {
    id: user.id,
    username: user.username,
    email: user.email,
    created_at: user.created_at
  };
}

async function getFullProfile(userId) {
  const res = await query(
    `SELECT
       u.id, u.username, u.email, u.created_at,
       p.avatar, p.level, p.xp, p.total_races, p.total_wins,
       p.selected_car_id, p.career_stage, p.achievements, p.completed_challenges,
       c.balance AS coins, c.lifetime_earned,
       l.highest_score, l.best_time_ms
     FROM users u
     JOIN player_profiles p ON p.user_id = u.id
     JOIN coins c ON c.user_id = u.id
     LEFT JOIN leaderboards l ON l.user_id = u.id
     WHERE u.id = $1`,
    [userId]
  );

  const profile = res.rows[0];
  if (!profile) return null;

  const historyRes = await query(
    `SELECT mode, map_id, car_id, score, distance_m, finish_time_ms, top_speed_kmh, placement, won, coins_earned, created_at
     FROM race_history
     WHERE user_id = $1
     ORDER BY created_at DESC
     LIMIT 12`,
    [userId]
  );

  profile.recent_races = historyRes.rows;
  return profile;
}

async function updateAvatar(userId, avatar) {
  const validAvatars = new Set([
    'helmet-cyan',
    'helmet-pink',
    'helmet-gold',
    'helmet-green',
    'flame-orange',
    'cyber-visor'
  ]);
  if (!validAvatars.has(avatar)) {
    throw Object.assign(new Error('Invalid avatar option'), { status: 400 });
  }
  await query(
    `UPDATE player_profiles SET avatar = $1, updated_at = NOW() WHERE user_id = $2`,
    [avatar, userId]
  );
  return getFullProfile(userId);
}

module.exports = {
  createUser,
  authenticateUser,
  getFullProfile,
  updateAvatar
};
