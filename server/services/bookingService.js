const Booking = require('../models/Booking');
const Resource = require('../models/Resource');
const ApiError = require('../utils/ApiError');
const { BOOKING_RULES } = require('../utils/bookingRules');
const {
  isValidDate,
  isValidTime,
  toMinutes,
  toTimeString,
  zonedDateTimeToUtc,
  todayKey,
  daysBetween,
} = require('../utils/dateTime');
const { withResourceDayLock } = require('./bookingLock');
const { config } = require('../config/env');
const { serializeBooking, serializeResourceSummary } = require('../utils/serializers');

const POPULATE = [
  { path: 'resource', select: 'name category location capacity openTime closeTime isActive' },
  { path: 'user', select: 'name email role' },
];

// ---------------------------------------------------------------------------
// Validation helpers
// ---------------------------------------------------------------------------

/**
 * Check everything about a requested window except overlaps:
 * format, past dates, operating hours, duration limits.
 */
function validateBookingWindow({ resource, date, startTime, endTime, now = new Date() }) {
  const errors = [];

  if (!isValidDate(date)) {
    throw ApiError.badRequest('Invalid booking details', [
      { field: 'date', message: 'Choose a valid date' },
    ]);
  }
  if (!isValidTime(startTime) || !isValidTime(endTime)) {
    throw ApiError.badRequest('Invalid booking details', [
      { field: 'startTime', message: 'Times must be in HH:mm format' },
    ]);
  }

  const start = toMinutes(startTime);
  const end = toMinutes(endTime);
  const open = toMinutes(resource.openTime);
  const close = toMinutes(resource.closeTime);
  const duration = end - start;

  if (duration <= 0) {
    errors.push({ field: 'endTime', message: 'End time must be after the start time' });
  } else if (duration < BOOKING_RULES.MIN_DURATION_MINUTES) {
    errors.push({
      field: 'endTime',
      message: `A booking must be at least ${BOOKING_RULES.MIN_DURATION_MINUTES} minutes long`,
    });
  } else if (duration > BOOKING_RULES.MAX_DURATION_MINUTES) {
    errors.push({
      field: 'endTime',
      message: `A booking can be at most ${BOOKING_RULES.MAX_DURATION_MINUTES / 60} hours long`,
    });
  }

  if (start < open || end > close) {
    errors.push({
      field: 'startTime',
      message: `This resource is only available from ${resource.openTime} to ${resource.closeTime}`,
    });
  }

  const today = todayKey(now, config.timeZone);
  if (date < today) {
    errors.push({ field: 'date', message: 'The booking date is in the past' });
  } else if (daysBetween(today, date) > BOOKING_RULES.MAX_ADVANCE_DAYS) {
    errors.push({
      field: 'date',
      message: `Bookings can be made at most ${BOOKING_RULES.MAX_ADVANCE_DAYS} days ahead`,
    });
  } else if (zonedDateTimeToUtc(date, startTime, config.timeZone) <= now) {
    errors.push({ field: 'startTime', message: 'The start time has already passed' });
  }

  if (errors.length > 0) {
    // Lead with the first problem so the message alone is useful, and keep
    // the full list for the form to highlight each field.
    throw ApiError.badRequest(errors[0].message, errors);
  }
}

/**
 * The core business rule.
 *
 *   existing.startTime < requested.endTime
 *   AND existing.endTime > requested.startTime
 *
 * compared for the same resource, the same date, and confirmed status only.
 * Because times are zero-padded "HH:mm" strings, MongoDB can compare them
 * directly. Back-to-back bookings (11:00-12:00 after 10:00-11:00) do not
 * conflict, and cancelled bookings are excluded by the status filter.
 */
async function findConflictingBooking({ resourceId, date, startTime, endTime, excludeBookingId }) {
  const query = {
    resource: resourceId,
    date,
    status: { $in: BOOKING_RULES.BLOCKING_STATUSES },
    startTime: { $lt: endTime },
    endTime: { $gt: startTime },
  };
  if (excludeBookingId) query._id = { $ne: excludeBookingId };

  return Booking.findOne(query).populate(POPULATE).lean();
}

function conflictError(conflict) {
  return ApiError.conflict(
    `That time overlaps an existing booking (${conflict.startTime}–${conflict.endTime}). Please choose another time.`,
    [{ field: 'startTime', message: 'This time range is already booked' }]
  );
}

async function getBookableResource(resourceId) {
  if (!resourceId || !/^[0-9a-fA-F]{24}$/.test(String(resourceId))) {
    throw ApiError.badRequest('Invalid booking details', [
      { field: 'resourceId', message: 'Choose a resource' },
    ]);
  }
  const resource = await Resource.findById(resourceId);
  if (!resource) throw ApiError.notFound('Resource not found');
  if (!resource.isActive) {
    throw ApiError.badRequest('This resource is not available for booking', [
      { field: 'resourceId', message: 'This resource is currently inactive' },
    ]);
  }
  return resource;
}

// ---------------------------------------------------------------------------
// Booking operations
// ---------------------------------------------------------------------------

/**
 * Create a booking. The window check runs first (cheap), then the lock, then
 * the overlap check right before the insert so the gap is as small as possible.
 */
async function createBooking({ user, resourceId, date, startTime, endTime, purpose }) {
  const resource = await getBookableResource(resourceId);
  validateBookingWindow({ resource, date, startTime, endTime });

  const created = await withResourceDayLock(
    { resourceId: resource._id, date },
    async () => {
      const conflict = await findConflictingBooking({
        resourceId: resource._id,
        date,
        startTime,
        endTime,
      });
      if (conflict) throw conflictError(conflict);

      const booking = await Booking.create({
        user: user._id,
        resource: resource._id,
        date,
        startTime,
        endTime,
        purpose: String(purpose).trim(),
        status: 'confirmed',
      });
      await booking.populate(POPULATE);
      return booking;
    }
  );

  return serializeBooking(created);
}

/**
 * Availability for one resource on one day: the existing bookings plus a
 * ready-to-render grid of 30 minute slots.
 */
async function getAvailability({ resourceId, date, now = new Date() }) {
  if (!isValidDate(date)) {
    throw ApiError.badRequest('Invalid availability request', [
      { field: 'date', message: 'Choose a valid date' },
    ]);
  }
  const resource = await getBookableResource(resourceId);

  const bookings = await Booking.find({
    resource: resource._id,
    date,
    status: { $in: BOOKING_RULES.BLOCKING_STATUSES },
  })
    .populate(POPULATE)
    .sort({ startTime: 1 })
    .lean();

  const open = toMinutes(resource.openTime);
  const close = toMinutes(resource.closeTime);
  const step = BOOKING_RULES.SLOT_STEP_MINUTES;

  const slots = [];
  for (let cursor = open; cursor + step <= close; cursor += step) {
    const slotStart = toTimeString(cursor);
    const slotEnd = toTimeString(cursor + step);
    const isPast = zonedDateTimeToUtc(date, slotStart, config.timeZone) <= now;

    const coveringBooking = bookings.find(
      (booking) => booking.startTime < slotEnd && booking.endTime > slotStart
    );

    slots.push({
      startTime: slotStart,
      endTime: slotEnd,
      // The UI colours each slot by this status.
      status: coveringBooking ? 'booked' : isPast ? 'past' : 'available',
      ...(coveringBooking ? { bookingId: coveringBooking._id.toString() } : {}),
    });
  }

  return {
    resource: serializeResourceSummary(resource),
    date,
    slots,
    bookings: bookings.map(serializeBooking),
    rules: {
      openTime: resource.openTime,
      closeTime: resource.closeTime,
      slotMinutes: step,
      minDurationMinutes: BOOKING_RULES.MIN_DURATION_MINUTES,
      maxDurationMinutes: BOOKING_RULES.MAX_DURATION_MINUTES,
      maxAdvanceDays: BOOKING_RULES.MAX_ADVANCE_DAYS,
    },
  };
}

/**
 * Shared authorisation for cancelling or rescheduling.
 * Admins may act on any booking; members only on their own, future ones.
 */
function assertCanModify(booking, user, action = 'modify') {
  const isOwner = booking.user._id.toString() === user._id.toString();
  const isAdmin = user.role === 'admin';

  if (!isOwner && !isAdmin) {
    throw ApiError.forbidden(`You can only ${action} your own bookings`);
  }
  if (booking.status === 'cancelled') {
    throw ApiError.badRequest('This booking is already cancelled');
  }
  if (!isAdmin && booking.startsAt <= new Date()) {
    throw ApiError.forbidden(`You cannot ${action} a booking that has already started`);
  }
}

async function getBookingForUser(id, user) {
  const booking = await Booking.findById(id).populate(POPULATE);
  if (!booking) throw ApiError.notFound('Booking not found');
  const isOwner = booking.user._id.toString() === user._id.toString();
  if (!isOwner && user.role !== 'admin') {
    throw ApiError.forbidden('You can only view your own bookings');
  }
  return booking;
}

async function cancelBooking({ id, user, reason }) {
  const booking = await Booking.findById(id).populate(POPULATE);
  if (!booking) throw ApiError.notFound('Booking not found');
  assertCanModify(booking, user, 'cancel');

  booking.status = 'cancelled';
  booking.cancelledAt = new Date();
  booking.cancelledBy = user._id;
  booking.cancellationReason = reason ? String(reason).trim() : null;
  await booking.save();

  return serializeBooking(booking);
}

/**
 * Move a booking to a new window. It keeps its identity and owner, and the
 * overlap check ignores the booking itself (excludeBookingId).
 */
async function rescheduleBooking({ id, user, date, startTime, endTime, purpose, now = new Date() }) {
  const booking = await Booking.findById(id).populate(POPULATE);
  if (!booking) throw ApiError.notFound('Booking not found');
  assertCanModify(booking, user, 'reschedule');

  const resource = booking.resource.isActive
    ? booking.resource
    : await Resource.findById(booking.resource._id);

  if (!resource.isActive) {
    throw ApiError.badRequest('This resource is no longer available for booking');
  }

  const nextDate = date ?? booking.date;
  const nextStart = startTime ?? booking.startTime;
  const nextEnd = endTime ?? booking.endTime;

  validateBookingWindow({ resource, date: nextDate, startTime: nextStart, endTime: nextEnd, now });

  const updated = await withResourceDayLock(
    { resourceId: resource._id, date: nextDate },
    async () => {
      const conflict = await findConflictingBooking({
        resourceId: resource._id,
        date: nextDate,
        startTime: nextStart,
        endTime: nextEnd,
        excludeBookingId: booking._id,
      });
      if (conflict) throw conflictError(conflict);

      booking.date = nextDate;
      booking.startTime = nextStart;
      booking.endTime = nextEnd;
      if (purpose !== undefined) booking.purpose = String(purpose).trim();
      await booking.save();
      await booking.populate(POPULATE);
      return booking;
    }
  );

  return serializeBooking(updated);
}

// ---------------------------------------------------------------------------
// Listing
// ---------------------------------------------------------------------------

/**
 * Member booking list.
 * scope=upcoming -> confirmed and not finished yet
 * scope=past     -> finished or cancelled
 */
async function listMyBookings({ user, status, scope, now = new Date() }) {
  const query = { user: user._id };
  if (status) query.status = status;

  if (scope === 'upcoming') {
    query.status = 'confirmed';
    query.endsAt = { $gte: now };
  } else if (scope === 'past') {
    query.$or = [{ status: 'cancelled' }, { endsAt: { $lt: now } }];
  }

  const sort = scope === 'upcoming' ? { startsAt: 1 } : { startsAt: -1 };
  const bookings = await Booking.find(query).populate(POPULATE).sort(sort).lean();

  return bookings.map(serializeBooking);
}

/**
 * Admin booking list with filters. Kept simple: newest-first, capped.
 */
async function listAllBookings({ status, resourceId, date, search, upcomingOnly, limit = 200 }) {
  const query = {};
  if (status) query.status = status;
  if (resourceId) query.resource = resourceId;
  if (date) query.date = date;
  if (upcomingOnly === 'true') {
    query.status = 'confirmed';
    query.startsAt = { $gte: new Date() };
  }

  let bookings = await Booking.find(query)
    .populate(POPULATE)
    .sort({ startsAt: -1 })
    .limit(Math.min(Number(limit) || 200, 500))
    .lean();

  // Search by resource name, member name or purpose after population, so the
  // query stays simple and readable.
  if (search) {
    const needle = String(search).trim().toLowerCase();
    bookings = bookings.filter((booking) => {
      const haystack = [
        booking.purpose,
        booking.resource?.name,
        booking.user?.name,
        booking.user?.email,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(needle);
    });
  }

  return bookings.map(serializeBooking);
}

module.exports = {
  createBooking,
  getAvailability,
  cancelBooking,
  rescheduleBooking,
  listMyBookings,
  listAllBookings,
  getBookingForUser,
  findConflictingBooking,
  validateBookingWindow,
};
