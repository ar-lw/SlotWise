const mongoose = require('mongoose');

/**
 * Concurrency guard for booking creation.
 *
 * A plain "check then insert" is not atomic: two requests can both read "no
 * conflict" and both insert. To avoid that we take a short-lived lock on one
 * (resource, date) pair, do the conflict check and the insert while holding
 * it, then release it.
 *
 * The unique index is what makes this safe: only one request can create the
 * lock document for a given resource and day.
 */
const bookingLockSchema = new mongoose.Schema(
  {
    resource: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resource',
      required: true,
    },
    date: { type: String, required: true },
    token: { type: String, required: true },
    // When the lock is considered abandoned (crashed request). Kept short.
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true }
);

bookingLockSchema.index({ resource: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('BookingLock', bookingLockSchema);
