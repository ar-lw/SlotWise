import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import PageHeader from '../components/ui/PageHeader';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Alert from '../components/ui/Alert';
import Badge, { StatusBadge } from '../components/ui/Badge';
import Skeleton from '../components/ui/Skeleton';
import ConfirmDialog from '../components/ConfirmDialog';
import RescheduleModal from '../components/RescheduleModal';
import { ArrowLeftIcon, BuildingIcon, CalendarIcon, ClockIcon, PinIcon, ShieldIcon } from '../components/icons';
import { bookingService } from '../services/bookingService';
import { toApiError } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { formatDate, formatDateTime, formatTimeRange, isUpcoming } from '../utils/dateTime';

export default function BookingDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  const { showToast } = useToast();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelOpen, setCancelOpen] = useState(false);
  const [rescheduleOpen, setRescheduleOpen] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const data = await bookingService.get(id);
      setBooking(data);
      setError('');
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleCancel = async (reason) => {
    try {
      const updated = await bookingService.cancel(id, reason);
      setBooking(updated);
      showToast('Booking cancelled.');
    } catch (err) {
      showToast(toApiError(err).message, 'error');
    }
  };

  const handleRescheduled = (updated) => {
    setBooking(updated);
    showToast('Booking moved to the new time.');
  };

  const backTo = isAdmin ? '/admin/bookings' : '/bookings';

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-32 w-full rounded-2xl" />
        <Skeleton className="h-56 w-full rounded-2xl" />
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div>
        <Link to={backTo} className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-ink-500 hover:text-ink-800">
          <ArrowLeftIcon className="h-4 w-4" />
          Back
        </Link>
        <Alert tone="error" title="Cannot open this booking">
          {error || 'The booking was not found.'}
        </Alert>
      </div>
    );
  }

  const canModify = booking.status === 'confirmed' && (isAdmin || isUpcoming(booking));
  const isOwner = booking.user?.id === user?.id;

  return (
    <div>
      <button
        type="button"
        onClick={() => navigate(backTo)}
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-ink-500 hover:text-ink-800"
      >
        <ArrowLeftIcon className="h-4 w-4" />
        Back to bookings
      </button>

      <PageHeader
        eyebrow="Booking details"
        title={booking.resource?.name || 'Resource'}
        description={`Reserved for ${booking.user?.name || 'a member'} on ${formatDate(booking.date)}.`}
        actions={
          canModify && (
            <>
              <Button variant="secondary" onClick={() => setRescheduleOpen(true)}>
                Reschedule
              </Button>
              <Button variant="danger" onClick={() => setCancelOpen(true)}>
                Cancel booking
              </Button>
            </>
          )
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card className="p-6">
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-base font-semibold text-ink-900">Reservation</h2>
            <StatusBadge status={booking.status} />
          </div>

          <dl className="mt-5 grid gap-5 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-ink-500">Date</dt>
              <dd className="mt-1 flex items-center gap-2 text-sm font-medium text-ink-900">
                <CalendarIcon className="h-4 w-4 text-brand-600" />
                {formatDate(booking.date)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-ink-500">Time</dt>
              <dd className="mt-1 flex items-center gap-2 text-sm font-medium text-ink-900">
                <ClockIcon className="h-4 w-4 text-brand-600" />
                {formatTimeRange(booking.startTime, booking.endTime)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-ink-500">Resource</dt>
              <dd className="mt-1 flex items-center gap-2 text-sm font-medium text-ink-900">
                <BuildingIcon className="h-4 w-4 text-brand-600" />
                <Link to={`/resources/${booking.resource?.id}`} className="hover:text-brand-700">
                  {booking.resource?.name}
                </Link>
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-ink-500">Location</dt>
              <dd className="mt-1 flex items-center gap-2 text-sm font-medium text-ink-900">
                <PinIcon className="h-4 w-4 text-brand-600" />
                {booking.resource?.location || '—'}
              </dd>
            </div>
          </dl>

          <div className="mt-6">
            <p className="text-xs font-medium uppercase tracking-wide text-ink-500">Purpose</p>
            <p className="mt-1 text-sm leading-relaxed text-ink-800">{booking.purpose}</p>
          </div>

          {booking.status === 'cancelled' && (
            <Alert tone="error" className="mt-6" title="This booking was cancelled">
              {booking.cancelledAt && <p>Cancelled on {formatDateTime(booking.cancelledAt)}.</p>}
              {booking.cancellationReason && <p className="mt-1">Reason: {booking.cancellationReason}</p>}
            </Alert>
          )}
        </Card>

        <div className="space-y-6">
          <Card className="p-6">
            <h2 className="text-base font-semibold text-ink-900">Booked by</h2>
            <div className="mt-4 flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-600 text-sm font-semibold text-white">
                {(booking.user?.name || '?')
                  .split(' ')
                  .map((part) => part[0])
                  .slice(0, 2)
                  .join('')
                  .toUpperCase()}
              </span>
              <div>
                <p className="text-sm font-semibold text-ink-900">
                  {booking.user?.name} {isOwner && <span className="text-ink-500">(you)</span>}
                </p>
                <p className="text-xs text-ink-500">{booking.user?.email}</p>
              </div>
            </div>
            <p className="mt-4 text-xs text-ink-500">Created {formatDateTime(booking.createdAt)}</p>
          </Card>

          <Card className="p-6">
            <h2 className="flex items-center gap-2 text-base font-semibold text-ink-900">
              <ShieldIcon className="h-4 w-4 text-brand-600" />
              Booking rules
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-ink-700">
              <li>Confirmed bookings block their time range for everyone else.</li>
              <li>Cancelled bookings immediately free the slot.</li>
              <li>Rescheduling checks the new window for conflicts.</li>
            </ul>
            {!canModify && booking.status === 'confirmed' && (
              <Badge className="mt-4" tone="neutral">
                This booking is in the past or already started
              </Badge>
            )}
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        onConfirm={handleCancel}
        title="Cancel this booking?"
        description={`${booking.resource?.name} · ${formatDate(booking.date)} · ${formatTimeRange(booking.startTime, booking.endTime)}`}
        confirmLabel="Cancel booking"
        withReason
      />

      <RescheduleModal
        open={rescheduleOpen}
        onClose={() => setRescheduleOpen(false)}
        booking={booking}
        onSaved={handleRescheduled}
      />
    </div>
  );
}
