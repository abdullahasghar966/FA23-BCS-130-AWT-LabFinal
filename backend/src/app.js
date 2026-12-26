import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import express from 'express';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import { requireRole, signToken } from './auth.js';
import { ApiError, conflict, invalid, notFound, unauthorized } from './errors.js';
import { STATUSES } from './status.js';

const MAX_ID = 2_147_483_647; // PostgreSQL INTEGER
const CORRELATION_ID = /^[\w.-]{1,100}$/;

const clean = (value) => (typeof value === 'string' ? value.replaceAll('\0', '').trim() : '');

function parseId(value) {
  const id = /^\d{1,10}$/.test(value) ? Number(value) : 0;
  return id >= 1 && id <= MAX_ID ? id : null;
}

function parseNumber(value, fallback, max) {
  const number = /^\d{1,9}$/.test(value) ? Number(value) : 0;
  return number >= 1 ? Math.min(number, max) : fallback;
}

export function createApp({ store, logger }) {
  const app = express();

  app.use(
    pinoHttp({
      logger,
      quietReqLogger: true,
      customAttributeKeys: { reqId: 'correlationId' },
      genReqId(req, res) {
        const given = req.headers['x-correlation-id'];
        const id = CORRELATION_ID.test(given ?? '') ? given : randomUUID();
        res.setHeader('x-correlation-id', id);
        return id;
      },
      // Never log headers: they hold access tokens.
      serializers: {
        req: (req) => ({ method: req.method, url: req.url }),
        res: (res) => ({ statusCode: res.statusCode }),
      },
    }),
  );
  app.use(helmet());
  app.use(express.json({ limit: '20kb' }));

  app.get('/', (_req, res) => {
    res.json({ name: 'Campus Resource Booking API', variant: '0 - Lab equipment / Loan', health: '/api/v1/health' });
  });

  const api = express.Router();
  app.use('/api/v1', api);

  api.get('/health', async (req, res) => {
    try {
      await store.ping();
      res.json({ status: 'ok', database: 'up' });
    } catch (error) {
      req.log.error({ err: error }, 'database check failed');
      res.status(503).json({ status: 'down', database: 'down' });
    }
  });

  api.post('/auth/login', async (req, res) => {
    const username = clean(req.body?.username);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const details = [];
    if (!username) details.push({ field: 'username', message: 'Username is required' });
    if (!password) details.push({ field: 'password', message: 'Password is required' });
    if (details.length) throw invalid(details);

    const user = await store.findUser(username);
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw unauthorized('Invalid username or password');
    }
    res.json({
      accessToken: signToken(user),
      user: { id: user.id, username: user.username, name: user.name, role: user.role },
    });
  });

  api.get('/resources', async (req, res) => {
    const page = parseNumber(req.query.page, 1, 100_000);
    const limit = parseNumber(req.query.limit, 9, 50);
    const { data, total } = await store.listResources({ page, limit, q: clean(req.query.q).slice(0, 100) });
    res.json({ data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  });

  api.get('/resources/:id', async (req, res) => {
    const id = parseId(req.params.id);
    const item = id && (await store.getResource(id));
    if (!item) throw notFound('Lab equipment not found');
    res.json({ data: item });
  });

  api.post('/bookings', requireRole('student'), async (req, res) => {
    const { resourceId, quantity } = req.body ?? {};
    const note = clean(req.body?.note);
    const details = [];
    if (!Number.isInteger(resourceId) || resourceId < 1) {
      details.push({ field: 'resourceId', message: 'Please choose an equipment item' });
    }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 1000) {
      details.push({ field: 'quantity', message: 'Quantity must be a whole number from 1 to 1000' });
    }
    if (note.length > 200) details.push({ field: 'note', message: 'Note must be 200 characters or fewer' });
    if (details.length) throw invalid(details);

    if (resourceId > MAX_ID) throw notFound('Lab equipment not found');
    const booking = await store.createBooking({ userId: req.user.id, resourceId, quantity, note });
    if (!booking) {
      const item = await store.getResource(resourceId);
      if (!item) throw notFound('Lab equipment not found');
      const left = item.unitsAvailable;
      throw conflict(
        'NOT_ENOUGH_UNITS',
        `Not enough units left: you asked for ${quantity}, but ${left} of ${item.totalUnits} ${left === 1 ? 'is' : 'are'} available for ${item.name}`,
      );
    }
    req.log.info({ bookingId: booking.id, resourceId, quantity }, 'loan created');
    res.status(201).json({ data: booking });
  });

  api.get('/bookings/mine', requireRole('student'), async (req, res) => {
    res.json({ data: await store.listBookings({ userId: req.user.id }) });
  });

  api.get('/bookings', requireRole('staff'), async (_req, res) => {
    res.json({ data: await store.listBookings() });
  });

  api.patch('/bookings/:id/status', requireRole('staff'), async (req, res) => {
    const next = req.body?.status;
    if (!STATUSES.includes(next)) {
      throw invalid([{ field: 'status', message: `Status must be one of: ${STATUSES.join(', ')}` }]);
    }
    const id = parseId(req.params.id);
    const booking = id && (await store.moveBooking(id, next));
    if (!booking) {
      const current = id && (await store.getBooking(id));
      if (!current) throw notFound('Loan not found');
      throw conflict(
        'INVALID_STATUS_CHANGE',
        `A loan cannot move from ${current.status} to ${next}: status only moves forward`,
      );
    }
    req.log.info({ bookingId: id, status: next }, 'loan status changed');
    res.json({ data: booking });
  });

  app.use((req) => {
    throw notFound(`No route for ${req.method} ${req.path}`);
  });

  app.use((err, req, res, _next) => {
    // Malformed JSON and oversized bodies arrive from Express with a 4xx status.
    const status = err.status >= 400 && err.status < 600 ? err.status : 500;
    if (status === 500) req.log.error({ err }, 'unexpected error');
    res.status(status).json({
      status,
      error: err instanceof ApiError ? err.error : status === 500 ? 'INTERNAL_ERROR' : 'BAD_REQUEST',
      message: status === 500 ? 'Something went wrong' : err.message,
      ...(err.details && { details: err.details }),
    });
  });

  return app;
}
