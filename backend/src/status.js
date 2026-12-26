// Forward-only loan lifecycle: each status lists the statuses it may move to.
export const TRANSITIONS = {
  pending: ['approved', 'rejected'],
  approved: ['checked_out'],
  checked_out: ['returned'],
  returned: [],
  rejected: [],
};

export const STATUSES = Object.keys(TRANSITIONS);

/** Statuses a loan may currently have in order to move to `next`. */
export const allowedFrom = (next) => STATUSES.filter((s) => TRANSITIONS[s].includes(next));

/** These statuses end a loan, so its units go back on the shelf. */
export const RELEASES_UNITS = ['returned', 'rejected'];
