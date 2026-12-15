/**
 * Date and time helpers.
 *
 * Convention used across the whole app:
 *  - `date` is a calendar day stored as the string "YYYY-MM-DD".
 *  - `startTime` / `endTime` are wall-clock strings "HH:mm" (24 hour).
 *  - Strings in that zero-padded format sort correctly, so MongoDB can
 *    compare them directly (e.g. startTime < "11:00").
 *  - `startsAt` / `endsAt` are Date values built as UTC so we can sort and
 *    answer "is this in the past?". They are derived, never user supplied.
 */

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

function isValidTime(value) {
  return typeof value === 'string' && TIME_RE.test(value);
}

function isValidDate(value) {
  if (typeof value !== 'string') return false;
  const match = DATE_RE.exec(value);
  if (!match) return false;
  const [, y, m, d] = match;
  const date = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
  return (
    date.getUTCFullYear() === Number(y) &&
    date.getUTCMonth() === Number(m) - 1 &&
    date.getUTCDate() === Number(d)
  );
}

/** "09:30" -> 570 */
function toMinutes(time) {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

/** 570 -> "09:30" */
function toTimeString(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Treat date + time as plain UTC values (no timezone conversion). */
function toDateTime(date, time) {
  return new Date(`${date}T${time}:00.000Z`);
}

/**
 * How far ahead of UTC a timezone is at a given moment (in milliseconds).
 * Uses Intl so daylight saving changes are handled without a dependency.
 */
function getTimeZoneOffsetMs(date, timeZone = 'UTC') {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const parts = Object.fromEntries(
    formatter.formatToParts(date).map((part) => [part.type, part.value])
  );
  const asUtc = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour) % 24,
    Number(parts.minute),
    Number(parts.second)
  );
  return asUtc - date.getTime();
}

/**
 * Turn a wall-clock date and time in `timeZone` into the real UTC instant.
 * Example: 10:00 in Asia/Kolkata becomes 04:30 UTC.
 */
function zonedDateTimeToUtc(date, time, timeZone = 'UTC') {
  const naive = toDateTime(date, time);
  // Apply the offset once, then refine it: the offset can differ by a few
  // hours across a DST boundary, so the second pass uses the corrected value.
  const firstGuess = new Date(naive.getTime() - getTimeZoneOffsetMs(naive, timeZone));
  const offset = getTimeZoneOffsetMs(firstGuess, timeZone);
  return new Date(naive.getTime() - offset);
}

/** Today's calendar day in `timeZone` as "YYYY-MM-DD". */
function todayKey(now = new Date(), timeZone = 'UTC') {
  if (timeZone === 'UTC') return now.toISOString().slice(0, 10);
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(now); // en-CA gives YYYY-MM-DD
}

/** Add days to a "YYYY-MM-DD" string. */
function addDays(dateKey, days) {
  const date = toDateTime(dateKey, '00:00');
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** Whole days from `fromKey` to `toKey` (to - from). */
function daysBetween(fromKey, toKey) {
  const diff = toDateTime(toKey, '00:00') - toDateTime(fromKey, '00:00');
  return Math.round(diff / 86400000);
}

module.exports = {
  isValidTime,
  isValidDate,
  toMinutes,
  toTimeString,
  toDateTime,
  zonedDateTimeToUtc,
  getTimeZoneOffsetMs,
  todayKey,
  addDays,
  daysBetween,
};
