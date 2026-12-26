import { seedEquipment, seedUsers } from '../seed-data.js';
import { allowedFrom, RELEASES_UNITS, STATUSES } from '../status.js';

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('student', 'staff')),
    password_hash TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS equipment (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    location TEXT NOT NULL,
    description TEXT NOT NULL,
    total_units INTEGER NOT NULL CHECK (total_units > 0),
    units_available INTEGER NOT NULL CHECK (units_available >= 0 AND units_available <= total_units)
  )`,
  `CREATE TABLE IF NOT EXISTS loans (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users (id),
    equipment_id INTEGER NOT NULL REFERENCES equipment (id),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    note TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (${STATUSES.map((s) => `'${s}'`).join(', ')})),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  'CREATE INDEX IF NOT EXISTS loans_user_id_idx ON loans (user_id)',
];

const RESOURCE_COLUMNS = `id, name, category, location, description,
  total_units AS "totalUnits", units_available AS "unitsAvailable"`;

const BOOKING_SELECT = `
  SELECT l.id, l.equipment_id AS "resourceId", e.name AS "resourceName", l.quantity, l.note, l.status,
         json_build_object('id', u.id, 'username', u.username, 'name', u.name) AS student,
         l.created_at AS "createdAt", l.updated_at AS "updatedAt"
  FROM loans l
  JOIN equipment e ON e.id = l.equipment_id
  JOIN users u ON u.id = l.user_id`;

/** PostgreSQL store. `pool` is a pg Pool, or anything with the same query/connect API. */
export function createPostgresStore(pool) {
  let ready;

  // Creates and seeds the tables once. Safe to run from several instances at the same time.
  async function setup() {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock(130130)');
      for (const statement of SCHEMA) await client.query(statement);

      const { rows } = await client.query(
        'SELECT (SELECT count(*) FROM users)::int AS users, (SELECT count(*) FROM equipment)::int AS equipment',
      );
      if (rows[0].users === 0) {
        for (const u of seedUsers()) {
          await client.query(
            'INSERT INTO users (username, name, role, password_hash) VALUES ($1, $2, $3, $4)',
            [u.username, u.name, u.role, u.passwordHash],
          );
        }
      }
      if (rows[0].equipment === 0) {
        for (const e of seedEquipment) {
          await client.query(
            `INSERT INTO equipment (name, category, location, description, total_units, units_available)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [e.name, e.category, e.location, e.description, e.totalUnits, e.unitsAvailable],
          );
        }
      }
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  }

  function ensureReady() {
    ready ??= setup().catch((error) => {
      ready = undefined; // try again on the next request
      throw error;
    });
    return ready;
  }

  async function query(sql, params) {
    await ensureReady();
    return (await pool.query(sql, params)).rows;
  }

  const getBooking = async (id) => (await query(`${BOOKING_SELECT} WHERE l.id = $1`, [id]))[0] ?? null;

  return {
    ensureReady,
    getBooking,

    async ping() {
      await query('SELECT 1');
    },

    async findUser(username) {
      const rows = await query(
        'SELECT id, username, name, role, password_hash AS "passwordHash" FROM users WHERE username = $1',
        [username],
      );
      return rows[0] ?? null;
    },

    async listResources({ page, limit, q }) {
      const where = `WHERE position(lower($1::text) IN lower(name || E'\\n' || category)) > 0`;
      const [data, count] = await Promise.all([
        query(`SELECT ${RESOURCE_COLUMNS} FROM equipment ${where} ORDER BY id LIMIT $2 OFFSET $3`, [
          q, limit, (page - 1) * limit,
        ]),
        query(`SELECT count(*)::int AS total FROM equipment ${where}`, [q]),
      ]);
      return { data, total: count[0].total };
    },

    async getResource(id) {
      return (await query(`SELECT ${RESOURCE_COLUMNS} FROM equipment WHERE id = $1`, [id]))[0] ?? null;
    },

    // One statement takes the units and creates the loan, so two students can never
    // both get the last unit. No row back means the units were not there.
    async createBooking({ userId, resourceId, quantity, note }) {
      const rows = await query(
        `WITH taken AS (
           UPDATE equipment SET units_available = units_available - $3::int
           WHERE id = $2 AND units_available >= $3::int
           RETURNING id
         )
         INSERT INTO loans (user_id, equipment_id, quantity, note)
         SELECT $1::int, taken.id, $3::int, $4::text FROM taken
         RETURNING id`,
        [userId, resourceId, quantity, note],
      );
      return rows[0] ? getBooking(rows[0].id) : null;
    },

    async listBookings({ userId } = {}) {
      return query(
        `${BOOKING_SELECT} WHERE $1::int IS NULL OR l.user_id = $1::int ORDER BY l.id DESC`,
        [userId ?? null],
      );
    },

    // The status check and the return of units also happen in one statement.
    async moveBooking(id, next) {
      const rows = await query(
        `WITH moved AS (
           UPDATE loans SET status = $2::text, updated_at = now()
           WHERE id = $1 AND status = ANY($3::text[])
           RETURNING id, equipment_id, quantity
         ), released AS (
           UPDATE equipment e SET units_available = e.units_available + moved.quantity
           FROM moved WHERE e.id = moved.equipment_id AND $4::boolean
           RETURNING e.id
         )
         SELECT id FROM moved`,
        [id, next, allowedFrom(next), RELEASES_UNITS.includes(next)],
      );
      return rows[0] ? getBooking(rows[0].id) : null;
    },
  };
}
