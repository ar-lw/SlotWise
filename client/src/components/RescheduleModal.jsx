import { useEffect, useState } from 'react';
import Modal from './ui/Modal';
import Button from './ui/Button';
import Input from './ui/Input';
import Select from './ui/Select';
import Alert from './ui/Alert';
import { bookingService } from '../services/bookingService';
import { toApiError, fieldErrorsFrom } from '../services/api';
import { BOOKING_RULES } from '../utils/bookingRules';
import { toMinutes, timeOptions, todayKey, addDays } from '../utils/dateTime';

/**
 * Change the date or time of an existing booking. The new window is checked
 * against that day's booked slots and again by the server.
 */
export default function RescheduleModal({ open, onClose, booking, onSaved }) {
  const [date, setDate] = useState(booking?.date || todayKey());
  const [startTime, setStartTime] = useState(booking?.startTime || '');
  const [endTime, setEndTime] = useState(booking?.endTime || '');
  const [dayBookings, setDayBookings] = useState([]);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const resource = booking?.resource;

  useEffect(() => {
    if (!open || !booking) return;
    setDate(booking.date);
    setStartTime(booking.startTime);
    setEndTime(booking.endTime);
    setErrors({});
    setFormError('');
  }, [open, booking]);

  // Load the target day so the user can see which windows are busy.
  useEffect(() => {
    if (!open || !booking || !date) return undefined;
    let cancelled = false;
    bookingService
      .availability(booking.resource.id, date)
      .then((data) => {
        if (cancelled) return;
        setDayBookings(data.bookings.filter((item) => item.id !== booking.id));
      })
      .catch(() => {
        if (!cancelled) setDayBookings([]);
      });
    return () => {
      cancelled = true;
    };
  }, [open, booking, date]);

  if (!booking || !resource) return null;

  const startOptions = timeOptions(resource.openTime || '08:00', resource.closeTime || '20:00')
    .slice(0, -1)
    .map((time) => ({ value: time, label: time }));
  const endOptions = timeOptions(resource.openTime || '08:00', resource.closeTime || '20:00')
    .slice(1)
    .map((time) => ({ value: time, label: time }));

  const validate = () => {
    const next = {};
    if (!date) next.date = 'Choose a date';
    if (!startTime || !endTime) next.endTime = 'Choose both times';
    if (startTime && endTime) {
      const duration = toMinutes(endTime) - toMinutes(startTime);
      if (duration <= 0) next.endTime = 'End time must be after the start time';
      else if (duration < BOOKING_RULES.MIN_DURATION_MINUTES)
        next.endTime = `Minimum length is ${BOOKING_RULES.MIN_DURATION_MINUTES} minutes`;
      else if (duration > BOOKING_RULES.MAX_DURATION_MINUTES)
        next.endTime = `Maximum length is ${BOOKING_RULES.MAX_DURATION_MINUTES / 60} hours`;
      else {
        const clash = dayBookings.find((item) => item.startTime < endTime && item.endTime > startTime);
        if (clash) next.startTime = `Already booked from ${clash.startTime} to ${clash.endTime}`;
      }
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    if (!validate()) return;

    setSaving(true);
    try {
      const updated = await bookingService.reschedule(booking.id, { date, startTime, endTime });
      onSaved?.(updated);
      onClose();
    } catch (error) {
      const apiError = toApiError(error);
      setFormError(apiError.message);
      setErrors(fieldErrorsFrom(apiError));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Reschedule booking"
      description={`${resource.name} · current slot ${booking.startTime}–${booking.endTime}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="reschedule-form" loading={saving}>
            Save new time
          </Button>
        </>
      }
    >
      <form id="reschedule-form" onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && <Alert tone="error">{formError}</Alert>}

        <Input
          label="New date"
          name="date"
          type="date"
          required
          min={todayKey()}
          max={addDays(todayKey(), BOOKING_RULES.MAX_ADVANCE_DAYS)}
          value={date}
          error={errors.date}
          onChange={(event) => setDate(event.target.value)}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Start time"
            name="startTime"
            required
            value={startTime}
            error={errors.startTime}
            onChange={(event) => setStartTime(event.target.value)}
            options={startOptions}
          />
          <Select
            label="End time"
            name="endTime"
            required
            value={endTime}
            error={errors.endTime}
            onChange={(event) => setEndTime(event.target.value)}
            options={endOptions}
          />
        </div>

        <div className="rounded-xl bg-slate-50 px-4 py-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">
            Busy on this day
          </p>
          {dayBookings.length === 0 ? (
            <p className="mt-1 text-sm text-ink-700">No other bookings. The whole day is free.</p>
          ) : (
            <ul className="mt-1 flex flex-wrap gap-2">
              {dayBookings.map((item) => (
                <li
                  key={item.id}
                  className="rounded-lg bg-white px-2.5 py-1 text-xs font-medium text-red-700 ring-1 ring-red-100"
                >
                  {item.startTime}–{item.endTime}
                </li>
              ))}
            </ul>
          )}
        </div>
      </form>
    </Modal>
  );
}
