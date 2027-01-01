const { Pool } = require('pg');
require('dotenv').config();

/** Infer whether TLS is required for a PostgreSQL connection string. */
function shouldUseSsl(connectionString) {
  if (process.env.PGSSL === 'true') return true;
  if (process.env.PGSSL === 'false') return false;
  if (!connectionString) return false;
  try {
    const parsed = new URL(connectionString);
    const sslMode = parsed.searchParams.get('sslmode');
    if (sslMode === 'disable') return false;
    if (sslMode === 'require' || sslMode === 'verify-full' || sslMode === 'verify-ca') return true;
    // Render external URLs & cloud Postgres use FQDNs requiring SSL; Render internal hostnames (e.g. dpg-xxx-a) do not.
    return parsed.hostname.includes('.') && parsed.hostname !== '127.0.0.1';
  } catch {
    return false;
  }
}

const poolConfig = process.env.DATABASE_URL
  ? {
      connectionString: process.env.DATABASE_URL,
      ssl: shouldUseSsl(process.env.DATABASE_URL) ? { rejectUnauthorized: false } : false
    }
  : {
      host: process.env.PGHOST || '127.0.0.1',
      port: parseInt(process.env.PGPORT || '5432', 10),
      user: process.env.PGUSER || 'postgres',
      password: process.env.PGPASSWORD || '',
      database: process.env.PGDATABASE || 'speed_rush_3d'
    };

const pool = new Pool(poolConfig);

pool.on('error', (err) => {
  console.error('[PostgreSQL] Unexpected idle client error:', err.message);
});

module.exports = {
  pool,
  query: (text, params) => pool.query(text, params)
};
