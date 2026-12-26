// The API tests, shared by memory.test.js and postgres.test.js so both stores behave the same.
import assert from 'node:assert/strict';
import { before, describe, test } from 'node:test';
import jwt from 'jsonwebtoken';
import pino from 'pino';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { config } from '../src/config.js';

const logger = pino({ level: 'silent' });
const V1 = '/api/v1';

export function testApi(name, makeStore) {
  describe(`API on the ${name} store`, () => {
    let app;
    let student;
    let student2;
    let staff;

    const login = async (username) => {
      const res = await request(app).post(`${V1}/auth/login`).send({ username, password: 'pass1234' });
      return `Bearer ${res.body.accessToken}`;
    };
    const book = (body, token = student) =>
      request(app).post(`${V1}/bookings`).set('Authorization', token).send(body);
    const move = (id, status, token = staff) =>
      request(app).patch(`${V1}/bookings/${id}/status`).set('Authorization', token).send({ status });
    const unitsLeft = async (id) => (await request(app).get(`${V1}/resources/${id}`)).body.data.unitsAvailable;
    const findByName = async (q) => (await request(app).get(`${V1}/resources`).query({ q })).body.data[0];

    before(async () => {
      app = createApp({ store: makeStore(), logger });
      student = await login('student1');
      student2 = await login('student2');
      staff = await login('staff1');
    });

    test('health is 200 with the database up', async () => {
      const res = await request(app).get(`${V1}/health`).expect(200);
      assert.equal(res.body.status, 'ok');
    });

    test('login returns a token and the user with a role', async () => {
      const res = await request(app)
        .post(`${V1}/auth/login`).send({ username: 'staff1', password: 'pass1234' }).expect(200);
      assert.ok(res.body.accessToken);
      assert.equal(res.body.user.role, 'staff');
      assert.equal(res.body.user.passwordHash, undefined);
    });

    test('login rejects wrong and missing credentials', async () => {
      await request(app).post(`${V1}/auth/login`).send({ username: 'student1', password: 'wrong' }).expect(401);
      await request(app).post(`${V1}/auth/login`).send({ username: 'nobody', password: 'pass1234' }).expect(401);
      await request(app).post(`${V1}/auth/login`).send({ username: 'student1' }).expect(422);
      await request(app).post(`${V1}/auth/login`).expect(422);
      await request(app)
        .post(`${V1}/auth/login`).set('Content-Type', 'application/json').send('{bad').expect(400);
    });

    test('resources are paginated', async () => {
      const first = await request(app).get(`${V1}/resources?page=1&limit=10`).expect(200);
      assert.equal(first.body.data.length, 10);
      assert.deepEqual(first.body.meta, { page: 1, limit: 10, total: 24, totalPages: 3 });
      const last = await request(app).get(`${V1}/resources?page=3&limit=10`).expect(200);
      assert.equal(last.body.data.length, 4);
      const odd = await request(app).get(`${V1}/resources?page=-1&limit=abc`).expect(200);
      assert.equal(odd.body.meta.page, 1);
      assert.equal(odd.body.meta.limit, 9);
    });

    test('resources can be searched, and wildcards are plain text', async () => {
      const res = await request(app).get(`${V1}/resources`).query({ q: 'ROBOT' }).expect(200);
      assert.ok(res.body.data.length > 0);
      assert.ok(res.body.data.every((e) => /robot/i.test(e.name + e.category)));
      const wildcard = await request(app).get(`${V1}/resources`).query({ q: '%' }).expect(200);
      assert.deepEqual(wildcard.body.meta, { page: 1, limit: 9, total: 0, totalPages: 0 });
    });

    test('one resource by id, and 404 for unknown ids', async () => {
      const res = await request(app).get(`${V1}/resources/1`).expect(200);
      assert.equal(res.body.data.id, 1);
      for (const id of ['9999', 'abc', '0', '-1', '9999999999']) {
        await request(app).get(`${V1}/resources/${id}`).expect(404);
      }
    });

    test('bookings need a valid student token', async () => {
      await request(app).post(`${V1}/bookings`).send({ resourceId: 1, quantity: 1 }).expect(401);
      await book({ resourceId: 1, quantity: 1 }, 'Bearer nonsense').expect(401);
      const expired = jwt.sign({ role: 'student' }, config.jwtSecret, { subject: '1', expiresIn: -10 });
      await book({ resourceId: 1, quantity: 1 }, `Bearer ${expired}`).expect(401);
      await book({ resourceId: 1, quantity: 1 }, staff).expect(403);
      await request(app).get(`${V1}/bookings/mine`).set('Authorization', staff).expect(403);
      await request(app).get(`${V1}/bookings`).set('Authorization', student).expect(403);
    });

    test('invalid bookings return 422 and unknown equipment 404', async () => {
      const res = await book({}).expect(422);
      assert.deepEqual(res.body.details.map((d) => d.field), ['resourceId', 'quantity']);
      await book({ resourceId: 1, quantity: 0 }).expect(422);
      await book({ resourceId: 1, quantity: 1.5 }).expect(422);
      await book({ resourceId: '1', quantity: 1 }).expect(422);
      await book({ resourceId: 1, quantity: 1, note: 'x'.repeat(201) }).expect(422);
      await book({ resourceId: 9999, quantity: 1 }).expect(404);
      await book({ resourceId: 9999999999, quantity: 1 }).expect(404);
    });

    test('a booking takes units and is listed only for its student', async () => {
      const item = await findByName('Digital Multimeter');
      const res = await book({ resourceId: item.id, quantity: 2, note: 'Lab 5' }).expect(201);
      assert.equal(res.body.data.status, 'pending');
      assert.equal(res.body.data.resourceName, 'Digital Multimeter');
      assert.equal(await unitsLeft(item.id), item.unitsAvailable - 2);

      const mine = await request(app).get(`${V1}/bookings/mine`).set('Authorization', student).expect(200);
      assert.equal(mine.body.data[0].id, res.body.data.id);
      const other = await request(app).get(`${V1}/bookings/mine`).set('Authorization', student2).expect(200);
      assert.equal(other.body.data.length, 0);
      const all = await request(app).get(`${V1}/bookings`).set('Authorization', staff).expect(200);
      assert.equal(all.body.data[0].student.username, 'student1');
    });

    test('409 when not enough units are left, and nothing is taken', async () => {
      const item = await findByName('Oscilloscope');
      const res = await book({ resourceId: item.id, quantity: item.unitsAvailable + 1 }).expect(409);
      assert.match(res.body.message, /^Not enough units left/);
      assert.equal(await unitsLeft(item.id), item.unitsAvailable);
    });

    test('only one of many simultaneous requests gets the last unit', async () => {
      const item = await findByName('Thermal Imaging Camera');
      assert.equal(item.unitsAvailable, 1);
      const results = await Promise.all(
        Array.from({ length: 6 }, (_, i) => book({ resourceId: item.id, quantity: 1 }, i % 2 ? student : student2)),
      );
      assert.deepEqual(results.map((r) => r.status).sort(), [201, 409, 409, 409, 409, 409]);
      assert.equal(await unitsLeft(item.id), 0);
    });

    test('status only moves forward, and returning gives units back', async () => {
      const item = await findByName('Quadcopter');
      const { id } = (await book({ resourceId: item.id, quantity: 1 }).expect(201)).body.data;

      await move(id, 'approved', student).expect(403);
      await move(id, 'lost').expect(422);
      await move(9999, 'approved').expect(404);
      await move(id, 'returned').expect(409);
      await move(id, 'approved').expect(200);
      await move(id, 'pending').expect(409);
      await move(id, 'checked_out').expect(200);
      assert.equal(await unitsLeft(item.id), item.unitsAvailable - 1);
      const done = await move(id, 'returned').expect(200);
      assert.equal(done.body.data.status, 'returned');
      assert.equal(await unitsLeft(item.id), item.unitsAvailable);
      await move(id, 'returned').expect(409);
      assert.equal(await unitsLeft(item.id), item.unitsAvailable);
    });

    test('rejecting a loan gives units back', async () => {
      const item = await findByName('Digital Microscope');
      const { id } = (await book({ resourceId: item.id, quantity: 3 }).expect(201)).body.data;
      assert.equal(await unitsLeft(item.id), 0);
      await move(id, 'rejected').expect(200);
      assert.equal(await unitsLeft(item.id), 3);
    });

    test('the correlation id is echoed, and unsafe values are replaced', async () => {
      const given = await request(app).get(`${V1}/health`).set('x-correlation-id', 'exam-FA23-BCS-130');
      assert.equal(given.headers['x-correlation-id'], 'exam-FA23-BCS-130');
      const unsafe = await request(app).get(`${V1}/health`).set('x-correlation-id', 'bad value!');
      assert.match(unsafe.headers['x-correlation-id'], /^[0-9a-f-]{36}$/);
    });

    test('unknown routes return a JSON 404', async () => {
      const res = await request(app).get(`${V1}/nothing`).expect(404);
      assert.equal(res.body.error, 'NOT_FOUND');
    });
  });
}
