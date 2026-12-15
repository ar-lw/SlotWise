const bookingService = require('../services/bookingService');
const statsService = require('../services/statsService');
const { sendSuccess } = require('../utils/response');

/** POST /api/bookings */
async function create(req, res) {
  const { resourceId, date, startTime, endTime, purpose } = req.body;
  const booking = await bookingService.createBooking({
    user: req.user,
    resourceId,
    date,
    startTime,
    endTime,
    purpose,
  });
  return sendSuccess(res, 201, { booking }, 'Booking confirmed');
}

/** GET /api/bookings/availability?resourceId=&date= */
async function availability(req, res) {
  const data = await bookingService.getAvailability({
    resourceId: req.query.resourceId,
    date: req.query.date,
  });
  return sendSuccess(res, 200, data);
}

/** GET /api/bookings/my */
async function myBookings(req, res) {
  const { status, scope } = req.query;
  const bookings = await bookingService.listMyBookings({ user: req.user, status, scope });
  return sendSuccess(res, 200, { bookings });
}

/** GET /api/bookings/my/stats */
async function myStats(req, res) {
  const stats = await statsService.getMemberStats(req.user._id);
  return sendSuccess(res, 200, stats);
}

/** GET /api/bookings (admin) */
async function listAll(req, res) {
  const { status, resourceId, date, search, upcomingOnly, limit } = req.query;
  const bookings = await bookingService.listAllBookings({
    status,
    resourceId,
    date,
    search,
    upcomingOnly,
    limit,
  });
  return sendSuccess(res, 200, { bookings });
}

/** GET /api/bookings/:id */
async function getOne(req, res) {
  const booking = await bookingService.getBookingForUser(req.params.id, req.user);
  return sendSuccess(res, 200, { booking });
}

/** PATCH /api/bookings/:id/cancel */
async function cancel(req, res) {
  const booking = await bookingService.cancelBooking({
    id: req.params.id,
    user: req.user,
    reason: req.body?.reason,
  });
  return sendSuccess(res, 200, { booking }, 'Booking cancelled');
}

/** PUT /api/bookings/:id */
async function reschedule(req, res) {
  const { date, startTime, endTime, purpose } = req.body;
  const booking = await bookingService.rescheduleBooking({
    id: req.params.id,
    user: req.user,
    date,
    startTime,
    endTime,
    purpose,
  });
  return sendSuccess(res, 200, { booking }, 'Booking updated');
}

module.exports = { create, availability, myBookings, myStats, listAll, getOne, cancel, reschedule };
