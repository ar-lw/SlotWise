const crypto = require('crypto');
const BookingLock = require('../models/BookingLock');
const ApiError = require('../utils/ApiError');

// A lock is abandoned after this long. Booking work takes milliseconds, so a
// short window is enough. Stale locks are reclaimed by the next request.
const LOCK_TTL_MS = 5000;
const MAX_ATTEMPTS = 15;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Run `task` while holding a per-(resource, day) lock.
 *
 * Why: "query for conflicts, then insert" is two steps. Two requests arriving
 * at the same time can both see no conflict and both insert, producing an
 * overlap. The lock serialises that critical section.
 *
 * How: the unique index on (resource, date) means only one lock document can
 * exist. Whoever creates it owns the day; everyone else retries briefly.
 *
 * Limits (documented in the README): the lock only protects code paths that
 * use it, it relies on a shared MongoDB, and a process that dies while holding
 * a lock blocks that day for up to LOCK_TTL_MS.
 */
async function withResourceDayLock({ resourceId, date }, task) {
  const token = crypto.randomUUID();

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + LOCK_TTL_MS);

    // 1. Reclaim a lock whose owner is gone.
    const reclaimed = await BookingLock.findOneAndUpdate(
      { resource: resourceId, date, expiresAt: { $lt: now } },
      { $set: { token, expiresAt } },
      { new: true }
    );

    if (reclaimed) {
      try {
        return await task();
      } finally {
        await BookingLock.deleteOne({ resource: resourceId, date, token });
      }
    }

    // 2. Otherwise try to create the lock ourselves.
    try {
      await BookingLock.create({ resource: resourceId, date, token, expiresAt });
      try {
        return await task();
      } finally {
        await BookingLock.deleteOne({ resource: resourceId, date, token });
      }
    } catch (error) {
      if (error.code !== 11000) throw error;
      // Someone else holds the lock for this resource and day.
    }

    // Small, growing back-off before retrying.
    await sleep(20 + attempt * 15);
  }

  throw ApiError.tooManyRequests(
    'This resource is receiving a lot of booking requests right now. Please try again.'
  );
}

module.exports = { withResourceDayLock };
