import pg from 'pg';
import { config } from '../config.js';
import { ApiError } from '../errors.js';
import { createMemoryStore } from './memory.js';
import { createPostgresStore } from './postgres.js';

/** Used in production when no database is configured: every call reports 503. */
function createUnavailableStore() {
  const fail = async () => {
    throw new ApiError(503, 'SERVICE_UNAVAILABLE', 'The database is not configured');
  };
  return new Proxy({}, { get: () => fail });
}

export function createStore(logger) {
  if (!config.databaseUrl) {
    if (config.isProduction) return createUnavailableStore();
    logger.warn('DATABASE_URL is not set: using the in-memory store');
    return createMemoryStore();
  }
  const pool = new pg.Pool({
    connectionString: config.databaseUrl,
    max: 5,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 10_000,
  });
  // An idle connection dropped by the server must not crash the process.
  pool.on('error', (error) => logger.error({ err: error }, 'idle database connection failed'));
  return createPostgresStore(pool);
}
