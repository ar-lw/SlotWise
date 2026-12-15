/**
 * Business rules for bookings. The frontend mirrors these values in
 * client/src/utils/bookingRules.js so the UI can warn early, but the server
 * is always the final authority.
 */
const BOOKING_RULES = {
  // Minimum length of one booking in minutes.
  MIN_DURATION_MINUTES: 30,
  // Longest single booking in minutes (4 hours).
  MAX_DURATION_MINUTES: 240,
  // How far in the future a booking may be placed.
  MAX_ADVANCE_DAYS: 60,
  // Granularity of the slot picker, in minutes.
  SLOT_STEP_MINUTES: 30,
  // Statuses that block a time range. Cancelled bookings never block.
  BLOCKING_STATUSES: ['confirmed'],
};

const RESOURCE_CATEGORIES = [
  'Seminar Hall',
  'Laboratory',
  'Projector',
  'Conference Room',
  'Meeting Room',
  'Other',
];

const PURPOSES = {
  MAX_LENGTH: 300,
  MIN_LENGTH: 5,
};

module.exports = { BOOKING_RULES, RESOURCE_CATEGORIES, PURPOSES };
