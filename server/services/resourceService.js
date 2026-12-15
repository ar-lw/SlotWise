const Resource = require('../models/Resource');
const Booking = require('../models/Booking');
const ApiError = require('../utils/ApiError');
const { toMinutes } = require('../utils/dateTime');

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function assertOperatingHours(openTime, closeTime) {
  if (toMinutes(closeTime) <= toMinutes(openTime)) {
    throw ApiError.badRequest('Closing time must be after opening time', [
      { field: 'closeTime', message: 'Closing time must be after opening time' },
    ]);
  }
}

/**
 * List resources.
 *  - Members only ever see active resources.
 *  - Admins may pass includeInactive=true to manage deactivated resources.
 */
async function listResources({ search, category, includeInactive, user }) {
  const query = {};

  const wantsInactive = includeInactive === 'true' || includeInactive === true;
  if (wantsInactive) {
    if (!user || user.role !== 'admin') {
      throw ApiError.forbidden('Only administrators can view inactive resources');
    }
  } else {
    query.isActive = true;
  }

  if (category) query.category = category;

  if (search) {
    const pattern = new RegExp(escapeRegex(String(search).trim()), 'i');
    query.$or = [{ name: pattern }, { location: pattern }, { description: pattern }];
  }

  const resources = await Resource.find(query).sort({ isActive: -1, name: 1 }).lean();

  // Attach upcoming booking counts so the list can show demand at a glance.
  const counts = await Booking.aggregate([
    {
      $match: {
        resource: { $in: resources.map((r) => r._id) },
        status: 'confirmed',
        endsAt: { $gte: new Date() },
      },
    },
    { $group: { _id: '$resource', count: { $sum: 1 } } },
  ]);
  const countByResource = new Map(counts.map((c) => [c._id.toString(), c.count]));

  return resources.map((resource) => ({
    ...resource,
    id: resource._id.toString(),
    upcomingBookings: countByResource.get(resource._id.toString()) || 0,
  }));
}

async function getResourceById(id, { user } = {}) {
  const resource = await Resource.findById(id);
  if (!resource) throw ApiError.notFound('Resource not found');

  // Inactive resources stay reachable for admins (and for members who already
  // have bookings on them), but members cannot book them again.
  if (!resource.isActive && (!user || user.role !== 'admin')) {
    throw ApiError.notFound('Resource not found');
  }

  return resource;
}

async function createResource(payload, userId) {
  assertOperatingHours(payload.openTime, payload.closeTime);

  const resource = await Resource.create({
    name: payload.name.trim(),
    description: payload.description.trim(),
    category: payload.category,
    location: payload.location.trim(),
    capacity: Number(payload.capacity),
    openTime: payload.openTime,
    closeTime: payload.closeTime,
    isActive: payload.isActive !== undefined ? payload.isActive : true,
    createdBy: userId,
  });

  return resource;
}

async function updateResource(id, payload) {
  const resource = await Resource.findById(id);
  if (!resource) throw ApiError.notFound('Resource not found');

  const nextOpen = payload.openTime ?? resource.openTime;
  const nextClose = payload.closeTime ?? resource.closeTime;
  assertOperatingHours(nextOpen, nextClose);

  const editable = ['name', 'description', 'category', 'location', 'capacity', 'openTime', 'closeTime', 'isActive'];
  editable.forEach((field) => {
    if (payload[field] !== undefined) {
      resource[field] = field === 'capacity' ? Number(payload[field]) : payload[field];
    }
  });

  await resource.save();
  return resource;
}

/**
 * Activate / deactivate. Deactivating does not delete history, and existing
 * future bookings are reported back so the admin can decide what to do.
 */
async function setResourceStatus(id, isActive) {
  const resource = await Resource.findById(id);
  if (!resource) throw ApiError.notFound('Resource not found');

  resource.isActive = isActive;
  await resource.save();

  const affectedBookings = isActive
    ? 0
    : await Booking.countDocuments({
        resource: resource._id,
        status: 'confirmed',
        endsAt: { $gte: new Date() },
      });

  return { resource, affectedBookings };
}

module.exports = {
  listResources,
  getResourceById,
  createResource,
  updateResource,
  setResourceStatus,
};
