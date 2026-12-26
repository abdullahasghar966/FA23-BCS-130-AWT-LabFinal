// Creates and seeds the tables in DATABASE_URL. Safe to run more than once.
import pg from 'pg';
import { config } from '../src/config.js';
import { createPostgresStore } from '../src/store/postgres.js';

if (!config.databaseUrl) {
  console.error('Set DATABASE_URL first (see .env.example).');
  process.exit(1);
}
const pool = new pg.Pool({ connectionString: config.databaseUrl, max: 2 });
try {
  const store = createPostgresStore(pool);
  await store.ensureReady();
  const { total } = await store.listResources({ page: 1, limit: 1, q: '' });
  console.log(`Database ready: ${total} equipment items.`);
} finally {
  await pool.end();
}
