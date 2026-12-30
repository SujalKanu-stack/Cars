const { pool } = require('../config/db');
const {
  CARS_CATALOG,
  VALID_MAPS,
  MAP_CHALLENGES,
  computeEffectiveMaxSpeed
} = require('../config/carCatalog');

const VALID_MODES = new Set(['quick-race', 'career', 'time-trial', 'endless', 'multiplayer']);
const DIFFICULTY_MULT = { easy: 0.85, medium: 1.0, hard: 1.25, pro: 1.5 };

async function recordRaceResult(userId, payload) {
  const {
    mode = 'endless',
    mapId = 'ktm-city',
    carId = 'apex-gtr',
    difficulty = 'medium',
    teamName = null,
    score = 0,
    distanceM = 0,
    finishTimeMs = null,
    topSpeedKmh = 0,
    placement = 1,
    won = false,
    driftSeconds = 0,
    careerStageAttempted = null
  } = payload;

  if (!VALID_MODES.has(mode)) throw Object.assign(new Error('Invalid race mode'), { status: 400 });
  if (!VALID_MAPS.has(mapId)) throw Object.assign(new Error('Invalid map'), { status: 400 });

  const car = CARS_CATALOG.find((c) => c.id === carId) || CARS_CATALOG[0];

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Enforce locked-car ownership server-side
    const ownedCheck = await client.query(
      `SELECT 1 FROM purchased_cars WHERE user_id = $1 AND car_id = $2`,
      [userId, car.id]
    );
    if (ownedCheck.rows.length === 0) {
      throw Object.assign(new Error('Cannot submit race with an unowned/locked car'), { status: 403 });
    }

    const upgRes = await client.query(
      `SELECT * FROM car_upgrades WHERE user_id = $1 AND car_id = $2`,
      [userId, car.id]
    );
    const maxAllowedSpeed = computeEffectiveMaxSpeed(car, upgRes.rows[0]) + 60;
    const clampedTopSpeed = Math.min(Math.max(0, Math.round(topSpeedKmh)), maxAllowedSpeed);
    const clampedDistance = Math.min(Math.max(0, Math.round(distanceM)), 50000);
    const clampedScore = Math.min(Math.max(0, Math.round(score)), 300000);
    const validPlacement = Math.min(Math.max(1, Math.round(placement)), 8);
    const safeDiff = DIFFICULTY_MULT[difficulty] ? difficulty : 'medium';

    let cleanFinishTime = finishTimeMs !== null && finishTimeMs > 0 ? Math.round(finishTimeMs) : null;
    if (cleanFinishTime !== null && clampedDistance > 0) {
      const minPossibleMs = (clampedDistance / (maxAllowedSpeed / 3.6)) * 1000 * 0.85;
      if (cleanFinishTime < minPossibleMs) {
        cleanFinishTime = Math.round(minPossibleMs);
      }
    }

    // Coin rewards scaled by difficulty & win placement
    const dMult = DIFFICULTY_MULT[safeDiff];
    let coinsEarned = Math.floor(clampedDistance / 36) + Math.floor(clampedScore / 100);
    if (mode === 'quick-race' || mode === 'career' || mode === 'multiplayer') {
      if (won) coinsEarned += mode === 'multiplayer' ? 650 : 450;
      else if (validPlacement === 2) coinsEarned += 260;
      else if (validPlacement === 3) coinsEarned += 160;
    } else if (mode === 'time-trial' && won) {
      coinsEarned += 400;
    }
    coinsEarned = Math.round(coinsEarned * dMult);
    coinsEarned = Math.max(40, Math.min(coinsEarned, 4000));

    const profileRes = await client.query(
      `SELECT * FROM player_profiles WHERE user_id = $1 FOR UPDATE`,
      [userId]
    );
    const profile = profileRes.rows[0];
    const completedChallenges = Array.isArray(profile.completed_challenges)
      ? [...profile.completed_challenges]
      : [];
    const achievements = Array.isArray(profile.achievements)
      ? [...profile.achievements]
      : [];

    const challenge = MAP_CHALLENGES[mapId];
    let challengeCompletedNow = null;
    if (challenge && !completedChallenges.includes(challenge.id)) {
      let met = false;
      if (mapId === 'ktm-city' && clampedScore >= 2800) met = true;
      if (mapId === 'pashupatinath' && clampedTopSpeed >= 240) met = true;
      if (mapId === 'boudhanath' && clampedDistance >= 1800) met = true;
      if (mapId === 'swayambhunath' && clampedDistance >= 2000) met = true;
      if (mapId === 'nagarkot' && won) met = true;
      if (mapId === 'bhaktapur' && won) met = true;

      if (met) {
        completedChallenges.push(challenge.id);
        coinsEarned += challenge.rewardCoins;
        challengeCompletedNow = challenge;
      }
    }

    const newAchievements = [];
    const unlockAch = (name) => {
      if (!achievements.includes(name)) {
        achievements.push(name);
        newAchievements.push(name);
      }
    };

    if (won) unlockAch('First Victory');
    if (clampedTopSpeed >= 250) unlockAch('Speed Demon 250+');
    if (clampedTopSpeed >= 340) unlockAch('Formula Velocity 340+');
    if (driftSeconds >= 3) unlockAch('Drift Master');
    if (mode === 'multiplayer' && won) unlockAch('Multiplayer Champion');
    if (teamName && won) unlockAch('Team Victory');

    let nextCareerStage = profile.career_stage;
    if (mode === 'career' && won && careerStageAttempted === profile.career_stage && profile.career_stage < 6) {
      nextCareerStage = profile.career_stage + 1;
    }

    const xpEarned = Math.floor(coinsEarned * 0.55) + (won ? 150 : 50);
    const totalXp = profile.xp + xpEarned;
    const newLevel = Math.max(1, Math.floor(totalXp / 500) + 1);

    await client.query(
      `INSERT INTO race_history
       (user_id, mode, map_id, car_id, difficulty, team_name, score, distance_m, finish_time_ms, top_speed_kmh, placement, won, coins_earned)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
      [
        userId,
        mode,
        mapId,
        car.id,
        safeDiff,
        teamName,
        clampedScore,
        clampedDistance,
        cleanFinishTime,
        clampedTopSpeed,
        validPlacement,
        Boolean(won),
        coinsEarned
      ]
    );

    const coinUpdate = await client.query(
      `UPDATE coins
       SET balance = balance + $1, lifetime_earned = lifetime_earned + $1, updated_at = NOW()
       WHERE user_id = $2
       RETURNING balance`,
      [coinsEarned, userId]
    );

    await client.query(
      `UPDATE player_profiles
       SET total_races = total_races + 1,
           total_wins = total_wins + $1,
           xp = $2,
           level = $3,
           career_stage = $4,
           achievements = $5::jsonb,
           completed_challenges = $6::jsonb,
           updated_at = NOW()
       WHERE user_id = $7`,
      [
        won ? 1 : 0,
        totalXp,
        newLevel,
        nextCareerStage,
        JSON.stringify(achievements),
        JSON.stringify(completedChallenges),
        userId
      ]
    );

    await client.query(
      `INSERT INTO leaderboards (user_id, highest_score, best_time_ms, total_wins, updated_at)
       VALUES ($1, $2, $3, $4, NOW())
       ON CONFLICT (user_id) DO UPDATE SET
         highest_score = GREATEST(leaderboards.highest_score, EXCLUDED.highest_score),
         best_time_ms = CASE
           WHEN EXCLUDED.best_time_ms IS NULL THEN leaderboards.best_time_ms
           WHEN leaderboards.best_time_ms IS NULL THEN EXCLUDED.best_time_ms
           ELSE LEAST(leaderboards.best_time_ms, EXCLUDED.best_time_ms)
         END,
         total_wins = leaderboards.total_wins + EXCLUDED.total_wins,
         updated_at = NOW()`,
      [userId, clampedScore, won ? cleanFinishTime : null, won ? 1 : 0]
    );

    await client.query('COMMIT');

    return {
      coinsEarned,
      newBalance: coinUpdate.rows[0].balance,
      xpEarned,
      level: newLevel,
      careerStage: nextCareerStage,
      challengeCompleted: challengeCompletedNow,
      newAchievements,
      validatedScore: clampedScore
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = {
  recordRaceResult
};
