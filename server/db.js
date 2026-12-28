import pg from 'pg';

const { Pool } = pg;

let pool = null;
let isConnected = false;
let lastConnectionError = null;

/**
 * Connect to Supabase PostgreSQL using DATABASE_URL from server/.env.
 * Does not crash the server if the URL is missing or unreachable so /api/health
 * can report the real connection state honestly.
 */
export async function connectDB() {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    isConnected = false;
    lastConnectionError = 'DATABASE_URL is not set in server/.env';
    console.warn(`[db] ${lastConnectionError}`);
    return false;
  }

  try {
    pool = new Pool({
      connectionString,
      ssl: { rejectUnauthorized: false },
    });

    await pool.query('SELECT 1');
    isConnected = true;
    lastConnectionError = null;
    console.log('[db] Connected to Supabase PostgreSQL');
    return true;
  } catch (error) {
    isConnected = false;
    lastConnectionError = error.message;
    console.error(`[db] Connection failed: ${error.message}`);
    return false;
  }
}

export function getPool() {
  return pool;
}

export function getDatabaseStatus() {
  return {
    state: isConnected ? 'connected' : 'disconnected',
    error: lastConnectionError,
  };
}
