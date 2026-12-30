const { pool } = require('./db');
const { CARS_CATALOG } = require('./carCatalog');

async function initDb() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username VARCHAR(32) UNIQUE NOT NULL,
        email VARCHAR(120) UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS cars (
        id VARCHAR(40) PRIMARY KEY,
        name VARCHAR(64) NOT NULL,
        brand VARCHAR(48) NOT NULL DEFAULT 'Speed Rush',
        inspired_by VARCHAR(80) NOT NULL DEFAULT '',
        category VARCHAR(32) NOT NULL,
        sound_profile VARCHAR(24) NOT NULL DEFAULT 'supercar',
        price INT NOT NULL DEFAULT 0,
        default_color VARCHAR(16) NOT NULL,
        base_speed INT NOT NULL,
        base_accel INT NOT NULL,
        base_handling INT NOT NULL,
        base_braking INT NOT NULL,
        base_engine INT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        sort_order INT NOT NULL DEFAULT 0
      );
    `);

    // Idempotent column migrations for existing DB installs
    await client.query(`ALTER TABLE cars ADD COLUMN IF NOT EXISTS brand VARCHAR(48) NOT NULL DEFAULT 'Speed Rush';`);
    await client.query(`ALTER TABLE cars ADD COLUMN IF NOT EXISTS inspired_by VARCHAR(80) NOT NULL DEFAULT '';`);
    await client.query(`ALTER TABLE cars ADD COLUMN IF NOT EXISTS sound_profile VARCHAR(24) NOT NULL DEFAULT 'supercar';`);

    await client.query(`
      CREATE TABLE IF NOT EXISTS player_profiles (
        user_id INT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        avatar VARCHAR(32) NOT NULL DEFAULT 'helmet-cyan',
        level INT NOT NULL DEFAULT 1,
        xp INT NOT NULL DEFAULT 0,
        total_races INT NOT NULL DEFAULT 0,
        total_wins INT NOT NULL DEFAULT 0,
        selected_car_id VARCHAR(40) NOT NULL DEFAULT 'apex-gtr',
        career_stage INT NOT NULL DEFAULT 1,
        achievements JSONB NOT NULL DEFAULT '[]'::jsonb,
        completed_challenges JSONB NOT NULL DEFAULT '[]'::jsonb,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS coins (
        user_id INT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        balance INT NOT NULL DEFAULT 3000 CHECK (balance >= 0),
        lifetime_earned INT NOT NULL DEFAULT 3000,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS purchased_cars (
        id SERIAL PRIMARY KEY,
        user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        car_id VARCHAR(40) NOT NULL REFERENCES cars(id) ON DELETE CASCADE,
        paint_color VARCHAR(16) NOT NULL,
        wheel_style VARCHAR(32) NOT NULL DEFAULT 'multi-spoke',
        caliper_color VARCHAR(16) NOT NULL DEFAULT '#ff2244',
        purchased_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE (user_id, car_id)
      );
    `);

    await client.query(`ALTER TABLE purchased_cars ADD COLUMN IF NOT EXISTS wheel_style VARCHAR(32) NOT NULL DEFAULT 'multi-spoke';`);
    await client.query(`ALTER TABLE purchased_cars ADD COLUMN IF NOT EXISTS caliper_color VARCHAR(16) NOT NULL DEFAULT '#ff2244';`);

    await client.query(`
      CREATE TABLE IF NOT EXISTS car_upgrades (
        id SERIAL PRIMARY KEY,
        user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        car_id VARCHAR(40) NOT NULL REFERENCES cars(id) ON DELETE CASCADE,
        engine_level INT NOT NULL DEFAULT 1 CHECK (engine_level BETWEEN 1 AND 5),
        accel_level INT NOT NULL DEFAULT 1 CHECK (accel_level BETWEEN 1 AND 5),
        speed_level INT NOT NULL DEFAULT 1 CHECK (speed_level BETWEEN 1 AND 5),
        handling_level INT NOT NULL DEFAULT 1 CHECK (handling_level BETWEEN 1 AND 5),
        braking_level INT NOT NULL DEFAULT 1 CHECK (braking_level BETWEEN 1 AND 5),
        UNIQUE (user_id, car_id)
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS race_history (
        id SERIAL PRIMARY KEY,
        user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        mode VARCHAR(32) NOT NULL,
        map_id VARCHAR(40) NOT NULL,
        car_id VARCHAR(40) NOT NULL,
        difficulty VARCHAR(16) NOT NULL DEFAULT 'medium',
        team_name VARCHAR(40),
        score INT NOT NULL DEFAULT 0,
        distance_m INT NOT NULL DEFAULT 0,
        finish_time_ms INT,
        top_speed_kmh INT NOT NULL DEFAULT 0,
        placement INT NOT NULL DEFAULT 1,
        won BOOLEAN NOT NULL DEFAULT FALSE,
        coins_earned INT NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await client.query(`ALTER TABLE race_history ADD COLUMN IF NOT EXISTS difficulty VARCHAR(16) NOT NULL DEFAULT 'medium';`);
    await client.query(`ALTER TABLE race_history ADD COLUMN IF NOT EXISTS team_name VARCHAR(40);`);

    await client.query(`
      CREATE TABLE IF NOT EXISTS leaderboards (
        user_id INT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        highest_score INT NOT NULL DEFAULT 0,
        best_time_ms INT,
        total_wins INT NOT NULL DEFAULT 0,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS multiplayer_rooms (
        code VARCHAR(12) PRIMARY KEY,
        name VARCHAR(64) NOT NULL,
        host_user_id INT REFERENCES users(id) ON DELETE SET NULL,
        map_id VARCHAR(40) NOT NULL DEFAULT 'ktm-city',
        race_mode VARCHAR(16) NOT NULL DEFAULT 'ffa',
        target_distance INT NOT NULL DEFAULT 2200,
        max_players INT NOT NULL DEFAULT 6,
        is_private BOOLEAN NOT NULL DEFAULT FALSE,
        status VARCHAR(24) NOT NULL DEFAULT 'waiting',
        teams_config JSONB NOT NULL DEFAULT '[]'::jsonb,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await client.query(`ALTER TABLE multiplayer_rooms ADD COLUMN IF NOT EXISTS race_mode VARCHAR(16) NOT NULL DEFAULT 'ffa';`);
    await client.query(`ALTER TABLE multiplayer_rooms ADD COLUMN IF NOT EXISTS teams_config JSONB NOT NULL DEFAULT '[]'::jsonb;`);

    await client.query(`
      CREATE TABLE IF NOT EXISTS teams (
        id SERIAL PRIMARY KEY,
        room_code VARCHAR(12) REFERENCES multiplayer_rooms(code) ON DELETE CASCADE,
        team_key VARCHAR(24) NOT NULL,
        name VARCHAR(48) NOT NULL,
        color VARCHAR(16) NOT NULL DEFAULT '#ef4444',
        score INT NOT NULL DEFAULT 0,
        member_names JSONB NOT NULL DEFAULT '[]'::jsonb,
        is_winner BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await client.query(`CREATE INDEX IF NOT EXISTS idx_race_history_created ON race_history(created_at DESC);`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_race_history_user ON race_history(user_id);`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_leaderboards_score ON leaderboards(highest_score DESC);`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_teams_room ON teams(room_code);`);

    // Remove obsolete placeholder car rows ONLY if nobody owns them
    const validIds = CARS_CATALOG.map((c) => c.id);
    await client.query(
      `DELETE FROM cars
       WHERE id <> ALL($1::text[])
         AND id NOT IN (SELECT DISTINCT car_id FROM purchased_cars)
         AND id NOT IN (SELECT DISTINCT selected_car_id FROM player_profiles)`,
      [validIds]
    );

    // Seed/update all 14 showroom cars
    for (const car of CARS_CATALOG) {
      await client.query(
        `
        INSERT INTO cars (id, name, brand, inspired_by, category, sound_profile, price, default_color, base_speed, base_accel, base_handling, base_braking, base_engine, description, sort_order)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
        ON CONFLICT (id) DO UPDATE SET
          name = EXCLUDED.name,
          brand = EXCLUDED.brand,
          inspired_by = EXCLUDED.inspired_by,
          category = EXCLUDED.category,
          sound_profile = EXCLUDED.sound_profile,
          price = EXCLUDED.price,
          default_color = EXCLUDED.default_color,
          base_speed = EXCLUDED.base_speed,
          base_accel = EXCLUDED.base_accel,
          base_handling = EXCLUDED.base_handling,
          base_braking = EXCLUDED.base_braking,
          base_engine = EXCLUDED.base_engine,
          description = EXCLUDED.description,
          sort_order = EXCLUDED.sort_order;
        `,
        [
          car.id,
          car.name,
          car.brand,
          car.inspiredBy,
          car.category,
          car.soundProfile,
          car.price,
          car.defaultColor,
          car.baseSpeed,
          car.baseAccel,
          car.baseHandling,
          car.baseBraking,
          car.baseEngine,
          car.description,
          car.sortOrder
        ]
      );
    }

    await client.query('COMMIT');
    console.log(`[DB] PostgreSQL schema and ${CARS_CATALOG.length}-car showroom catalog initialized.`);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { initDb };
