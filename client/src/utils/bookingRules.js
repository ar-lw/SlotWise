/**
 * These numbers mirror server/utils/bookingRules.js.
 *
 * The client uses them to give instant feedback, but the API re-checks every
 * rule. If you change a rule, change it in both files.
 */
export const BOOKING_RULES = {
  MIN_DURATION_MINUTES: 30,
  MAX_DURATION_MINUTES: 240,
  MAX_ADVANCE_DAYS: 60,
  SLOT_STEP_MINUTES: 30,
};

export const RESOURCE_CATEGORIES = [
  'Seminar Hall',
  'Laboratory',
  'Projector',
  'Conference Room',
  'Meeting Room',
  'Other',
];
