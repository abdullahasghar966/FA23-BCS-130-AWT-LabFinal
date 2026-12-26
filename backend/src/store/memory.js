import { seedEquipment, seedUsers } from '../seed-data.js';
import { allowedFrom, RELEASES_UNITS } from '../status.js';

/** In-memory store for local development and tests. Data resets on restart. */
export function createMemoryStore() {
  const users = seedUsers().map((user, i) => ({ id: i + 1, ...user }));
  const equipment = seedEquipment.map((item, i) => ({ id: i + 1, ...item }));
  const loans = [];

  const toBooking = (loan) => {
    const user = users.find((u) => u.id === loan.userId);
    return {
      id: loan.id,
      resourceId: loan.resourceId,
      resourceName: equipment.find((e) => e.id === loan.resourceId).name,
      quantity: loan.quantity,
      note: loan.note,
      status: loan.status,
      student: { id: user.id, username: user.username, name: user.name },
      createdAt: loan.createdAt,
      updatedAt: loan.updatedAt,
    };
  };

  return {
    async ping() {},

    async findUser(username) {
      return users.find((u) => u.username === username) ?? null;
    },

    async listResources({ page, limit, q }) {
      const term = q.toLowerCase();
      const matches = equipment.filter((e) => `${e.name}\n${e.category}`.toLowerCase().includes(term));
      const start = (page - 1) * limit;
      return { data: matches.slice(start, start + limit).map((e) => ({ ...e })), total: matches.length };
    },

    async getResource(id) {
      const item = equipment.find((e) => e.id === id);
      return item ? { ...item } : null;
    },

    async createBooking({ userId, resourceId, quantity, note }) {
      const item = equipment.find((e) => e.id === resourceId);
      if (!item || item.unitsAvailable < quantity) return null;
      item.unitsAvailable -= quantity;
      const now = new Date().toISOString();
      const loan = {
        id: loans.length + 1, userId, resourceId, quantity, note,
        status: 'pending', createdAt: now, updatedAt: now,
      };
      loans.push(loan);
      return toBooking(loan);
    },

    async getBooking(id) {
      const loan = loans.find((l) => l.id === id);
      return loan ? toBooking(loan) : null;
    },

    async listBookings({ userId } = {}) {
      return loans.filter((l) => !userId || l.userId === userId).map(toBooking).reverse();
    },

    async moveBooking(id, next) {
      const loan = loans.find((l) => l.id === id);
      if (!loan || !allowedFrom(next).includes(loan.status)) return null;
      loan.status = next;
      loan.updatedAt = new Date().toISOString();
      if (RELEASES_UNITS.includes(next)) {
        equipment.find((e) => e.id === loan.resourceId).unitsAvailable += loan.quantity;
      }
      return toBooking(loan);
    },
  };
}
