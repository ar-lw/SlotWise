/**
 * Convert Mongoose documents into predictable JSON for the client.
 * Populated refs are handled so a booking always has a readable
 * `resource` object and a `user` object when available.
 */
function serializeUserSummary(user) {
  if (!user) return null;
  if (typeof user === 'string') return { id: user };
  return {
    id: (user._id || user.id || '').toString(),
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

function serializeResourceSummary(resource) {
  if (!resource) return null;
  if (typeof resource === 'string') return { id: resource };
  return {
    id: (resource._id || resource.id || '').toString(),
    name: resource.name,
    category: resource.category,
    location: resource.location,
    capacity: resource.capacity,
    openTime: resource.openTime,
    closeTime: resource.closeTime,
    isActive: resource.isActive,
  };
}

function serializeBooking(booking) {
  const raw = typeof booking.toObject === 'function' ? booking.toObject() : booking;
  return {
    id: raw._id.toString(),
    date: raw.date,
    startTime: raw.startTime,
    endTime: raw.endTime,
    startsAt: raw.startsAt,
    endsAt: raw.endsAt,
    purpose: raw.purpose,
    status: raw.status,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
    cancelledAt: raw.cancelledAt || null,
    cancellationReason: raw.cancellationReason || null,
    resource: serializeResourceSummary(raw.resource),
    user: serializeUserSummary(raw.user),
  };
}

module.exports = { serializeBooking, serializeResourceSummary, serializeUserSummary };
