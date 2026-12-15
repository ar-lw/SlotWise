import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import PageHeader from '../components/ui/PageHeader';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Skeleton from '../components/ui/Skeleton';
import AvailabilityGrid from '../components/AvailabilityGrid';
import BookingForm from '../components/BookingForm';
import { ArrowLeftIcon, BuildingIcon, ClockIcon, PinIcon, UsersIcon } from '../components/icons';
import { resourceService } from '../services/resourceService';
import { bookingService } from '../services/bookingService';
import { toApiError } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { todayKey, addDays, formatDate, relativeDayLabel, formatTimeRange } from '../utils/dateTime';
import { BOOKING_RULES } from '../utils/bookingRules';

export default function ResourceDetailPage() {
  const { id } = useParams();
  const { showToast } = useToast();
  const { isAdmin } = useAuth();
  const [resource, setResource] = useState(null);
  const [loadingResource, setLoadingResource] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [date, setDate] = useState(todayKey());
  const [availability, setAvailability] = useState(null);
  const [loadingSlots, setLoadingSlots] = useState(true);
  const [slotsError, setSlotsError] = useState('');
  const [selectedStart, setSelectedStart] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoadingResource(true);
    resourceService
      .get(id)
      .then((data) => {
        if (!cancelled) {
          setResource(data);
          setLoadError('');
        }
      })
      .catch((error) => {
        if (!cancelled) setLoadError(toApiError(error).message);
      })
      .finally(() => {
        if (!cancelled) setLoadingResource(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const loadAvailability = useCallback(
    async (targetDate, { quiet = false } = {}) => {
      if (!quiet) setLoadingSlots(true);
      try {
        const data = await bookingService.availability(id, targetDate);
        setAvailability(data);
        setSlotsError('');
      } catch (error) {
        setSlotsError(toApiError(error).message);
      } finally {
        setLoadingSlots(false);
      }
    },
    [id]
  );

  useEffect(() => {
    if (!resource) return;
    setSelectedStart('');
    loadAvailability(date);
  }, [resource, date, loadAvailability]);

  const handleBooked = (booking) => {
    showToast(`Booking confirmed for ${formatDate(booking.date)}, ${formatTimeRange(booking.startTime, booking.endTime)}`);
    setSelectedStart('');
    loadAvailability(date, { quiet: true });
  };

  if (loadingResource) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-40 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (loadError || !resource) {
    return (
      <div>
        <Link to="/resources" className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-ink-500 hover:text-ink-800">
          <ArrowLeftIcon className="h-4 w-4" />
          Back to resources
        </Link>
        <Alert tone="error" title="Resource unavailable">
          {loadError || 'This resource could not be loaded.'}
        </Alert>
      </div>
    );
  }

  const dayBookings = availability?.bookings || [];
  const slots = availability?.slots || [];
  const dayIsFull = !loadingSlots && slots.length > 0 && slots.every((slot) => slot.status !== 'available');

  return (
    <div>
      <Link
        to={isAdmin ? '/admin/resources' : '/resources'}
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-ink-500 hover:text-ink-800"
      >
        <ArrowLeftIcon className="h-4 w-4" />
        {isAdmin ? 'Back to resource management' : 'Back to resources'}
      </Link>

      <PageHeader
        eyebrow={resource.category}
        title={resource.name}
        description={resource.description}
        actions={<Badge tone={resource.isActive === false ? 'danger' : 'success'}>{resource.isActive === false ? 'Inactive' : 'Active'}</Badge>}
      />

      {resource.isActive === false && (
        <Alert tone="warning" className="mb-6" title="This resource is inactive">
          Members cannot create new bookings for it. You can still review its history.
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <Card className="p-6">
            <h2 className="text-base font-semibold text-ink-900">About this resource</h2>
            <dl className="mt-4 grid gap-4 sm:grid-cols-3">
              <div className="flex items-start gap-3">
                <PinIcon className="mt-0.5 h-4 w-4 text-brand-600" />
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-ink-500">Location</dt>
                  <dd className="mt-0.5 text-sm font-medium text-ink-900">{resource.location}</dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <UsersIcon className="mt-0.5 h-4 w-4 text-brand-600" />
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-ink-500">Capacity</dt>
                  <dd className="mt-0.5 text-sm font-medium text-ink-900">{resource.capacity} people</dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <ClockIcon className="mt-0.5 h-4 w-4 text-brand-600" />
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-ink-500">Open hours</dt>
                  <dd className="mt-0.5 text-sm font-medium text-ink-900">
                    {formatTimeRange(resource.openTime, resource.closeTime)}
                  </dd>
                </div>
              </div>
            </dl>
          </Card>

          <Card className="p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-base font-semibold text-ink-900">Availability</h2>
                <p className="mt-0.5 text-sm text-ink-500">
                  {relativeDayLabel(date)} · updates when you pick another day
                </p>
              </div>
              <Input
                label="Date"
                name="availability-date"
                type="date"
                value={date}
                min={todayKey()}
                max={addDays(todayKey(), BOOKING_RULES.MAX_ADVANCE_DAYS)}
                onChange={(event) => setDate(event.target.value)}
                className="sm:w-52"
              />
            </div>

            {slotsError && (
              <Alert tone="error" className="mt-4">
                {slotsError}
              </Alert>
            )}

            {dayIsFull && (
              <Alert tone="warning" className="mt-4">
                Every slot on this day is booked or already past. Try another date.
              </Alert>
            )}

            <div className="mt-5">
              <AvailabilityGrid
                slots={slots}
                loading={loadingSlots}
                selectedStart={selectedStart}
                onSelectSlot={(slot) => setSelectedStart(slot.startTime)}
              />
            </div>

            <p className="mt-4 text-xs text-ink-500">
              Tap a free slot to start a booking, or choose exact times in the form.
            </p>
          </Card>

          <Card className="p-6">
            <h2 className="text-base font-semibold text-ink-900">Booked on {formatDate(date)}</h2>
            {dayBookings.length === 0 ? (
              <p className="mt-2 text-sm text-ink-500">
                No confirmed bookings yet. The whole day is free inside opening hours.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-slate-100">
                {dayBookings.map((booking) => (
                  <li key={booking.id} className="flex items-start justify-between gap-4 py-3">
                    <div>
                      <p className="text-sm font-semibold text-ink-900">
                        {booking.startTime}–{booking.endTime}
                      </p>
                      <p className="mt-0.5 text-sm text-ink-500">{booking.purpose}</p>
                    </div>
                    <Badge tone="danger">Reserved</Badge>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-4 flex items-center gap-1.5 text-xs text-ink-500">
              <BuildingIcon className="h-3.5 w-3.5" />
              Member names are private here; admins see full booking details.
            </p>
          </Card>
        </div>

        <div>
          <Card className="p-6 lg:sticky lg:top-24">
            <h2 className="text-base font-semibold text-ink-900">Reserve a slot</h2>
            <p className="mt-0.5 text-sm text-ink-500">
              {selectedStart ? `Start time selected: ${selectedStart}` : 'Choose a date and time.'}
            </p>

            <div className="mt-5">
              {resource.isActive === false ? (
                <Alert tone="info">
                  New bookings are disabled while this resource is inactive.
                </Alert>
              ) : (
                <BookingForm
                  resource={resource}
                  date={date}
                  onDateChange={setDate}
                  selectedStart={selectedStart}
                  bookings={dayBookings}
                  onBooked={handleBooked}
                />
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
