const { initDb } = require('./initDb');
const { pool } = require('./db');

(async () => {
  try {
    await initDb();
    await pool.end();
    process.exit(0);
  } catch (err) {
    console.error('[DB Init Error]', err);
    process.exit(1);
  }
})();
