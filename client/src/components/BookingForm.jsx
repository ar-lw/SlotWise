import { useEffect, useMemo, useState } from 'react';
import Button from './ui/Button';
import Select from './ui/Select';
import Input from './ui/Input';
import Textarea from './ui/Textarea';
import Alert from './ui/Alert';
import { bookingService } from '../services/bookingService';
import { toApiError, fieldErrorsFrom } from '../services/api';
import { BOOKING_RULES } from '../utils/bookingRules';
import { toMinutes, timeOptions, todayKey, addDays } from '../utils/dateTime';

/**
 * Booking form for one resource.
 *
 * It validates the same rules as the API for fast feedback, but it still
 * submits and lets the server decide. A 409 from the API (someone booked the
 * slot in another tab) is shown as a clear conflict message.
 */
export default function BookingForm({
  resource,
  date,
  onDateChange,
  selectedStart,
  bookings = [],
  onBooked,
}) {
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [purpose, setPurpose] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const startOptions = useMemo(
    () => timeOptions(resource.openTime, resource.closeTime, BOOKING_RULES.SLOT_STEP_MINUTES).slice(0, -1),
    [resource.openTime, resource.closeTime]
  );
  const endOptions = useMemo(
    () => timeOptions(resource.openTime, resource.closeTime, BOOKING_RULES.SLOT_STEP_MINUTES).slice(1),
    [resource.openTime, resource.closeTime]
  );

  // When the user clicks a free tile in the availability grid, fill the form.
  useEffect(() => {
    if (!selectedStart) return;
    setStartTime(selectedStart);
    const nextEnd = toMinutes(selectedStart) + BOOKING_RULES.SLOT_STEP_MINUTES;
    setEndTime(
      `${String(Math.floor(nextEnd / 60)).padStart(2, '0')}:${String(nextEnd % 60).padStart(2, '0')}`
    );
  }, [selectedStart]);

  const validate = () => {
    const next = {};
    if (!date) next.date = 'Choose a date';
    if (!startTime) next.startTime = 'Choose a start time';
    if (!endTime) next.endTime = 'Choose an end time';
    if (purpose.trim().length < 5) next.purpose = 'Describe the purpose in at least 5 characters';

    if (startTime && endTime) {
      const duration = toMinutes(endTime) - toMinutes(startTime);
      if (duration <= 0) next.endTime = 'End time must be after the start time';
      else if (duration < BOOKING_RULES.MIN_DURATION_MINUTES)
        next.endTime = `Minimum booking length is ${BOOKING_RULES.MIN_DURATION_MINUTES} minutes`;
      else if (duration > BOOKING_RULES.MAX_DURATION_MINUTES)
        next.endTime = `Maximum booking length is ${BOOKING_RULES.MAX_DURATION_MINUTES / 60} hours`;
      else {
        const clash = bookings.find(
          (booking) => booking.startTime < endTime && booking.endTime > startTime
        );
        if (clash) next.startTime = `Already booked from ${clash.startTime} to ${clash.endTime}`;
      }
    }

    if (date && date < todayKey()) next.date = 'The booking date is in the past';
    if (date && date > addDays(todayKey(), BOOKING_RULES.MAX_ADVANCE_DAYS))
      next.date = `Pick a date within ${BOOKING_RULES.MAX_ADVANCE_DAYS} days`;

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      const booking = await bookingService.create({
        resourceId: resource.id,
        date,
        startTime,
        endTime,
        purpose: purpose.trim(),
      });
      setPurpose('');
      setStartTime('');
      setEndTime('');
      onBooked?.(booking);
    } catch (error) {
      const apiError = toApiError(error);
      setFormError(apiError.message);
      setErrors((current) => ({ ...current, ...fieldErrorsFrom(apiError) }));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {formError && <Alert tone="error">{formError}</Alert>}

      <Input
        label="Booking date"
        name="date"
        type="date"
        required
        min={todayKey()}
        max={addDays(todayKey(), BOOKING_RULES.MAX_ADVANCE_DAYS)}
        value={date}
        error={errors.date}
        onChange={(event) => onDateChange(event.target.value)}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          label="Start time"
          name="startTime"
          required
          value={startTime}
          error={errors.startTime}
          onChange={(event) => setStartTime(event.target.value)}
          options={[{ value: '', label: 'Select start' }, ...startOptions.map((time) => ({ value: time, label: time }))]}
        />
        <Select
          label="End time"
          name="endTime"
          required
          value={endTime}
          error={errors.endTime}
          onChange={(event) => setEndTime(event.target.value)}
          options={[{ value: '', label: 'Select end' }, ...endOptions.map((time) => ({ value: time, label: time }))]}
        />
      </div>

      <Textarea
        label="Purpose"
        name="purpose"
        required
        rows={3}
        maxLength={300}
        value={purpose}
        error={errors.purpose}
        hint="A short note helps the admin understand the reservation."
        placeholder="For example: weekly robotics club build session"
        onChange={(event) => setPurpose(event.target.value)}
      />

      <div className="rounded-xl bg-slate-50 px-4 py-3 text-xs text-ink-500">
        Bookings last {BOOKING_RULES.MIN_DURATION_MINUTES} to{' '}
        {BOOKING_RULES.MAX_DURATION_MINUTES / 60} hours and must fit inside{' '}
        {resource.openTime}–{resource.closeTime}. The server re-checks availability when you
        submit.
      </div>

      <Button type="submit" className="w-full" size="lg" loading={submitting}>
        Confirm booking
      </Button>
    </form>
  );
}
