const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const Resource = require('../models/Resource');
const { serializeBooking } = require('../utils/serializers');
const { todayKey, zonedDateTimeToUtc } = require('../utils/dateTime');
const { config } = require('../config/env');

const POPULATE = [
  { path: 'resource', select: 'name category location openTime closeTime isActive' },
  { path: 'user', select: 'name email role' },
];

/** Counters shown on the admin dashboard. */
async function getAdminStats() {
  const now = new Date();
  const dayStart = zonedDateTimeToUtc(todayKey(now, config.timeZone), '00:00', config.timeZone);
  const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);

  const [
    totalResources,
    activeResources,
    totalBookings,
    cancelledBookings,
    upcomingBookings,
    todayBookings,
    memberCount,
  ] = await Promise.all([
    Resource.countDocuments(),
    Resource.countDocuments({ isActive: true }),
    Booking.countDocuments(),
    Booking.countDocuments({ status: 'cancelled' }),
    Booking.countDocuments({ status: 'confirmed', startsAt: { $gte: now } }),
    Booking.countDocuments({
      status: 'confirmed',
      startsAt: { $gte: dayStart, $lt: dayEnd },
    }),
    mongoose.model('User').countDocuments({ role: 'member' }),
  ]);

  const recentBookings = await Booking.find()
    .populate(POPULATE)
    .sort({ createdAt: -1 })
    .limit(6)
    .lean();

  const topResources = await Booking.aggregate([
    { $match: { status: 'confirmed' } },
    { $group: { _id: '$resource', bookings: { $sum: 1 } } },
    { $sort: { bookings: -1 } },
    { $limit: 5 },
    {
      $lookup: {
        from: 'resources',
        localField: '_id',
        foreignField: '_id',
        as: 'resource',
      },
    },
    { $unwind: { path: '$resource', preserveNullAndEmptyArrays: true } },
    {
      $project: {
        _id: 0,
        resourceId: '$_id',
        name: '$resource.name',
        category: '$resource.category',
        bookings: 1,
      },
    },
  ]);

  return {
    totals: {
      resources: totalResources,
      activeResources,
      inactiveResources: totalResources - activeResources,
      bookings: totalBookings,
      confirmedBookings: totalBookings - cancelledBookings,
      cancelledBookings,
      upcomingBookings,
      todayBookings,
      members: memberCount,
    },
    recentBookings: recentBookings.map(serializeBooking),
    topResources,
  };
}

/** Counters and next reservations shown on the member dashboard. */
async function getMemberStats(userId) {
  const now = new Date();

  const [totalBookings, upcomingBookings, cancelledBookings, completedBookings] =
    await Promise.all([
      Booking.countDocuments({ user: userId }),
      Booking.countDocuments({ user: userId, status: 'confirmed', startsAt: { $gte: now } }),
      Booking.countDocuments({ user: userId, status: 'cancelled' }),
      Booking.countDocuments({ user: userId, status: 'confirmed', endsAt: { $lt: now } }),
    ]);

  const upcoming = await Booking.find({
    user: userId,
    status: 'confirmed',
    endsAt: { $gte: now },
  })
    .populate(POPULATE)
    .sort({ startsAt: 1 })
    .limit(5)
    .lean();

  const recent = await Booking.find({
    user: userId,
    $or: [{ status: 'cancelled' }, { endsAt: { $lt: now } }],
  })
    .populate(POPULATE)
    .sort({ startsAt: -1 })
    .limit(5)
    .lean();

  return {
    totals: {
      bookings: totalBookings,
      upcoming: upcomingBookings,
      completed: completedBookings,
      cancelled: cancelledBookings,
    },
    upcomingBookings: upcoming.map(serializeBooking),
    recentBookings: recent.map(serializeBooking),
  };
}

module.exports = { getAdminStats, getMemberStats };
