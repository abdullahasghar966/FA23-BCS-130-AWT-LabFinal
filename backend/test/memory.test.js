import assert from 'node:assert/strict';
import { test } from 'node:test';
import pino from 'pino';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { createMemoryStore } from '../src/store/memory.js';
import { testApi } from './suite.js';

testApi('memory', () => createMemoryStore());

test('health is 503 when the database is down', async () => {
  const store = { ping: async () => { throw new Error('down'); } };
  const app = createApp({ store, logger: pino({ level: 'silent' }) });
  const res = await request(app).get('/api/v1/health').expect(503);
  assert.equal(res.body.status, 'down');
});
