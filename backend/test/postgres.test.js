// PGlite is real PostgreSQL compiled to WebAssembly, so there is nothing to install.
import { PGlite } from '@electric-sql/pglite';
import { createPostgresStore } from '../src/store/postgres.js';
import { testApi } from './suite.js';

testApi('postgres', () => {
  const db = new PGlite();
  const query = (sql, params) => db.query(sql, params);
  return createPostgresStore({ query, connect: async () => ({ query, release() {} }) });
});
