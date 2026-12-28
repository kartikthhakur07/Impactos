import mongoose from 'mongoose';

let lastConnectionError = null;

/**
 * Connect to MongoDB Atlas using MONGODB_URI from server/.env.
 * Does not crash the server if the URI is missing or unreachable so /api/health
 * can report the real connection state honestly.
 */
export async function connectDB() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    lastConnectionError = 'MONGODB_URI is not set in server/.env';
    console.warn(`[db] ${lastConnectionError}`);
    return false;
  }

  try {
    await mongoose.connect(uri);
    lastConnectionError = null;
    console.log('[db] Connected to MongoDB');
    return true;
  } catch (error) {
    lastConnectionError = error.message;
    console.error(`[db] Connection failed: ${error.message}`);
    return false;
  }
}

export function getDatabaseStatus() {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };

  const state = states[mongoose.connection.readyState] ?? 'unknown';

  return {
    state,
    error: lastConnectionError,
  };
}
