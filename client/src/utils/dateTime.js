/**
 * Date helpers for the UI.
 *
 * Dates are handled as "YYYY-MM-DD" strings in UTC, the same convention the
 * API uses. This avoids the classic bug where `new Date("2026-12-20")` shows
 * the previous day in a negative timezone.
 */

export function toDateTime(date, time = '00:00') {
  return new Date(`${date}T${time}:00.000Z`);
}

export function todayKey(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

export function addDays(dateKey, days) {
  const date = toDateTime(dateKey);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function formatDate(dateKey) {
  if (!dateKey) return '';
  return toDateTime(dateKey).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatDateShort(dateKey) {
  if (!dateKey) return '';
  return toDateTime(dateKey).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
}

export function formatTimeRange(startTime, endTime) {
  if (!startTime || !endTime) return '';
  return `${startTime} – ${endTime}`;
}

export function formatDateTime(value) {
  if (!value) return '';
  return new Date(value).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** "Today", "Tomorrow", or a formatted date. */
export function relativeDayLabel(dateKey) {
  const today = todayKey();
  if (dateKey === today) return 'Today';
  if (dateKey === addDays(today, 1)) return 'Tomorrow';
  return formatDate(dateKey);
}

/** Minutes since midnight for "HH:mm". */
export function toMinutes(time) {
  if (!time) return 0;
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

/** Build "HH:mm" options between two times. */
export function timeOptions(startTime, endTime, step = 30) {
  const options = [];
  for (let minutes = toMinutes(startTime); minutes <= toMinutes(endTime); minutes += step) {
    const h = String(Math.floor(minutes / 60)).padStart(2, '0');
    const m = String(minutes % 60).padStart(2, '0');
    options.push(`${h}:${m}`);
  }
  return options;
}

/** A booking is "upcoming" when it is confirmed and not finished yet. */
export function isUpcoming(booking) {
  return booking.status === 'confirmed' && new Date(booking.endsAt) >= new Date();
}
