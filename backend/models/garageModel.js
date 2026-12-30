const { pool, query } = require('../config/db');
const { CARS_CATALOG, UPGRADE_COSTS, VALID_WHEEL_STYLES } = require('../config/carCatalog');

const UPGRADE_STAT_COLUMNS = {
  engine: 'engine_level',
  accel: 'accel_level',
  speed: 'speed_level',
  handling: 'handling_level',
  braking: 'braking_level'
};

const SHOWROOM_IDS = new Set(CARS_CATALOG.map((c) => c.id));

async function getGarageForUser(userId) {
  const carsRes = await query(`SELECT * FROM cars ORDER BY sort_order ASC`);
  const ownedRes = userId
    ? await query(
        `SELECT car_id, paint_color, wheel_style, caliper_color FROM purchased_cars WHERE user_id = $1`,
        [userId]
      )
    : { rows: [{ car_id: 'apex-gtr', paint_color: '#00c8ff', wheel_style: 'multi-spoke', caliper_color: '#ff2244' }] };
  const upgradesRes = userId
    ? await query(`SELECT * FROM car_upgrades WHERE user_id = $1`, [userId])
    : { rows: [] };

  const ownedMap = new Map(ownedRes.rows.map((r) => [r.car_id, r]));
  const upgradeMap = new Map(upgradesRes.rows.map((r) => [r.car_id, r]));

  let selectedCarId = 'apex-gtr';
  let coins = 3000;
  if (userId) {
    const profRes = await query(
      `SELECT p.selected_car_id, c.balance
       FROM player_profiles p
       JOIN coins c ON c.user_id = p.user_id
       WHERE p.user_id = $1`,
      [userId]
    );
    if (profRes.rows[0]) {
      selectedCarId = profRes.rows[0].selected_car_id;
      coins = profRes.rows[0].balance;
    }
    // Safety: ensure selected car is actually owned
    if (!ownedMap.has(selectedCarId)) {
      selectedCarId = 'apex-gtr';
    }
  }

  // Show the 14 curated showroom cars (plus any legacy car the user owns)
  const cars = carsRes.rows
    .filter((c) => SHOWROOM_IDS.has(c.id) || ownedMap.has(c.id))
    .map((c) => {
      const owned = ownedMap.get(c.id);
      const upg = upgradeMap.get(c.id) || {
        engine_level: 1,
        accel_level: 1,
        speed_level: 1,
        handling_level: 1,
        braking_level: 1
      };

      return {
        id: c.id,
        name: c.name,
        brand: c.brand || 'Speed Rush',
        inspiredBy: c.inspired_by || '',
        category: c.category,
        soundProfile: c.sound_profile || 'supercar',
        price: c.price,
        defaultColor: c.default_color,
        paintColor: owned ? owned.paint_color : c.default_color,
        wheelStyle: owned ? owned.wheel_style || 'multi-spoke' : 'multi-spoke',
        caliperColor: owned ? owned.caliper_color || '#ff2244' : '#ff2244',
        unlocked: Boolean(owned),
        selected: c.id === selectedCarId,
        description: c.description,
        baseStats: {
          speed: c.base_speed,
          accel: c.base_accel,
          handling: c.base_handling,
          braking: c.base_braking,
          engine: c.base_engine
        },
        upgrades: {
          engine: upg.engine_level,
          accel: upg.accel_level,
          speed: upg.speed_level,
          handling: upg.handling_level,
          braking: upg.braking_level
        }
      };
    });

  return { coins, selectedCarId, cars, upgradeCosts: UPGRADE_COSTS };
}

async function buyCar(userId, carId) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const carRes = await client.query(`SELECT * FROM cars WHERE id = $1`, [carId]);
    const car = carRes.rows[0];
    if (!car) throw Object.assign(new Error('Car not found'), { status: 404 });

    const ownedRes = await client.query(
      `SELECT 1 FROM purchased_cars WHERE user_id = $1 AND car_id = $2`,
      [userId, carId]
    );
    if (ownedRes.rows.length > 0) {
      throw Object.assign(new Error('You already own this car'), { status: 400 });
    }

    const coinRes = await client.query(
      `SELECT balance FROM coins WHERE user_id = $1 FOR UPDATE`,
      [userId]
    );
    const balance = coinRes.rows[0]?.balance ?? 0;
    if (balance < car.price) {
      throw Object.assign(new Error(`Insufficient coins (need ${car.price.toLocaleString()}, have ${balance.toLocaleString()})`), { status: 400 });
    }

    await client.query(
      `UPDATE coins SET balance = balance - $1, updated_at = NOW() WHERE user_id = $2`,
      [car.price, userId]
    );

    await client.query(
      `INSERT INTO purchased_cars (user_id, car_id, paint_color, wheel_style, caliper_color)
       VALUES ($1, $2, $3, 'multi-spoke', '#ff2244')`,
      [userId, carId, car.default_color]
    );

    await client.query(
      `INSERT INTO car_upgrades (user_id, car_id) VALUES ($1, $2) ON CONFLICT (user_id, car_id) DO NOTHING`,
      [userId, carId]
    );

    await client.query(
      `UPDATE player_profiles SET selected_car_id = $1, updated_at = NOW() WHERE user_id = $2`,
      [carId, userId]
    );

    const countRes = await client.query(
      `SELECT COUNT(*)::int AS cnt FROM purchased_cars WHERE user_id = $1`,
      [userId]
    );
    if (countRes.rows[0].cnt >= 3) {
      await client.query(
        `UPDATE player_profiles
         SET achievements = CASE
           WHEN NOT (achievements @> '["Showroom Collector"]'::jsonb)
           THEN achievements || '["Showroom Collector"]'::jsonb
           ELSE achievements
         END
         WHERE user_id = $1`,
        [userId]
      );
    }

    await client.query('COMMIT');
    return getGarageForUser(userId);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function selectCar(userId, carId) {
  const ownedRes = await query(
    `SELECT 1 FROM purchased_cars WHERE user_id = $1 AND car_id = $2`,
    [userId, carId]
  );
  if (ownedRes.rows.length === 0) {
    throw Object.assign(new Error('Car is locked! Purchase it first in the showroom.'), { status: 403 });
  }
  await query(
    `UPDATE player_profiles SET selected_car_id = $1, updated_at = NOW() WHERE user_id = $2`,
    [carId, userId]
  );
  return getGarageForUser(userId);
}

async function updateCarColor(userId, carId, color) {
  if (!/^#[0-9a-fA-F]{6}$/.test(String(color || ''))) {
    throw Object.assign(new Error('Invalid hex paint color'), { status: 400 });
  }
  const res = await query(
    `UPDATE purchased_cars SET paint_color = $1 WHERE user_id = $2 AND car_id = $3 RETURNING car_id`,
    [color, userId, carId]
  );
  if (res.rows.length === 0) {
    throw Object.assign(new Error('Car must be purchased to customize paint'), { status: 403 });
  }
  return getGarageForUser(userId);
}

async function updateCarWheels(userId, carId, wheelStyle, caliperColor) {
  if (wheelStyle && !VALID_WHEEL_STYLES.has(wheelStyle)) {
    throw Object.assign(new Error('Invalid wheel style'), { status: 400 });
  }
  if (caliperColor && !/^#[0-9a-fA-F]{6}$/.test(String(caliperColor))) {
    throw Object.assign(new Error('Invalid brake caliper color'), { status: 400 });
  }
  const res = await query(
    `UPDATE purchased_cars
     SET wheel_style = COALESCE($1, wheel_style),
         caliper_color = COALESCE($2, caliper_color)
     WHERE user_id = $3 AND car_id = $4
     RETURNING car_id`,
    [wheelStyle || null, caliperColor || null, userId, carId]
  );
  if (res.rows.length === 0) {
    throw Object.assign(new Error('Car must be purchased to customize wheels'), { status: 403 });
  }
  return getGarageForUser(userId);
}

async function upgradeCarStat(userId, carId, statKey) {
  const column = UPGRADE_STAT_COLUMNS[statKey];
  if (!column) throw Object.assign(new Error('Invalid upgrade category'), { status: 400 });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const ownedRes = await client.query(
      `SELECT 1 FROM purchased_cars WHERE user_id = $1 AND car_id = $2`,
      [userId, carId]
    );
    if (ownedRes.rows.length === 0) {
      throw Object.assign(new Error('Car must be purchased before upgrading'), { status: 403 });
    }

    await client.query(
      `INSERT INTO car_upgrades (user_id, car_id) VALUES ($1, $2) ON CONFLICT (user_id, car_id) DO NOTHING`,
      [userId, carId]
    );

    const upgRes = await client.query(
      `SELECT * FROM car_upgrades WHERE user_id = $1 AND car_id = $2 FOR UPDATE`,
      [userId, carId]
    );
    const currentLevel = upgRes.rows[0][column];
    if (currentLevel >= 5) {
      throw Object.assign(new Error('Stat is already at maximum level (5)'), { status: 400 });
    }

    const cost = UPGRADE_COSTS[currentLevel];
    const coinRes = await client.query(
      `SELECT balance FROM coins WHERE user_id = $1 FOR UPDATE`,
      [userId]
    );
    const balance = coinRes.rows[0]?.balance ?? 0;
    if (balance < cost) {
      throw Object.assign(new Error(`Insufficient coins (need ${cost}, have ${balance})`), { status: 400 });
    }

    await client.query(
      `UPDATE coins SET balance = balance - $1, updated_at = NOW() WHERE user_id = $2`,
      [cost, userId]
    );

    await client.query(
      `UPDATE car_upgrades SET ${column} = ${column} + 1 WHERE user_id = $1 AND car_id = $2`,
      [userId, carId]
    );

    await client.query('COMMIT');
    return getGarageForUser(userId);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = {
  getGarageForUser,
  buyCar,
  selectCar,
  updateCarColor,
  updateCarWheels,
  upgradeCarStat
};
