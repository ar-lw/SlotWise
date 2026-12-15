import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/ui/PageHeader';
import Button from '../components/ui/Button';
import Alert from '../components/ui/Alert';
import EmptyState from '../components/ui/EmptyState';
import { SkeletonCards } from '../components/ui/Skeleton';
import BookingCard from '../components/BookingCard';
import ConfirmDialog from '../components/ConfirmDialog';
import RescheduleModal from '../components/RescheduleModal';
import { CalendarIcon, RefreshIcon, XIcon } from '../components/icons';
import { bookingService } from '../services/bookingService';
import { toApiError } from '../services/api';
import { useToast } from '../context/ToastContext';
import { isUpcoming } from '../utils/dateTime';

const TABS = [
  { id: 'all', label: 'All' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'past', label: 'Past & cancelled' },
];

export default function MyBookingsPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState('upcoming');
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [rescheduleTarget, setRescheduleTarget] = useState(null);

  const load = useCallback(
    async (scope) => {
      setLoading(true);
      try {
        const data = await bookingService.my(scope === 'all' ? {} : { scope });
        setBookings(data);
        setError('');
      } catch (err) {
        setError(toApiError(err).message);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    load(tab);
  }, [tab, load]);

  const handleCancel = async (reason) => {
    try {
      await bookingService.cancel(cancelTarget.id, reason);
      showToast('Booking cancelled. The slot is free again.');
      load(tab);
    } catch (err) {
      showToast(toApiError(err).message, 'error');
    }
  };

  const handleRescheduled = () => {
    showToast('Booking moved to the new time.');
    load(tab);
  };

  return (
    <div>
      <PageHeader
        title="My bookings"
        description="View, reschedule or cancel the slots you reserved."
        actions={
          <>
            <Button variant="secondary" onClick={() => load(tab)}>
              <RefreshIcon className="h-4 w-4" />
              Refresh
            </Button>
            <Button as={Link} to="/resources">
              <CalendarIcon className="h-4 w-4" />
              New booking
            </Button>
          </>
        }
      />

      <div className="mb-6 flex gap-1 rounded-xl bg-slate-100 p-1" role="tablist" aria-label="Booking filters">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition ${
              tab === item.id ? 'bg-white text-ink-900 shadow-sm' : 'text-ink-500 hover:text-ink-800'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {error && (
        <Alert tone="error" className="mb-6">
          {error}
        </Alert>
      )}

      {loading ? (
        <SkeletonCards count={3} className="h-24" />
      ) : bookings.length === 0 ? (
        <div className="surface">
          <EmptyState
            icon={CalendarIcon}
            title={
              tab === 'upcoming'
                ? 'Nothing booked yet'
                : tab === 'past'
                  ? 'No finished or cancelled bookings'
                  : 'No bookings yet'
            }
            description={
              tab === 'upcoming'
                ? 'Browse the available rooms and labs to make your first reservation.'
                : 'Bookings you finish or cancel will be listed here.'
            }
            action={
              <Button as={Link} to="/resources">
                Browse resources
              </Button>
            }
          />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {bookings.map((booking) => (
            <BookingCard
              key={booking.id}
              booking={booking}
              actions={
                isUpcoming(booking) && (
                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setRescheduleTarget(booking)}
                    >
                      Reschedule
                    </Button>
                    <Button
                      size="sm"
                      variant="dangerGhost"
                      onClick={() => setCancelTarget(booking)}
                    >
                      <XIcon className="h-4 w-4" />
                      Cancel
                    </Button>
                  </div>
                )
              }
            />
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleCancel}
        title="Cancel this booking?"
        description={
          cancelTarget
            ? `${cancelTarget.resource?.name} on ${cancelTarget.date}, ${cancelTarget.startTime}–${cancelTarget.endTime}`
            : ''
        }
        confirmLabel="Cancel booking"
        withReason
      />

      <RescheduleModal
        open={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        booking={rescheduleTarget}
        onSaved={handleRescheduled}
      />
    </div>
  );
}
