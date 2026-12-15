import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/ui/PageHeader';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Alert from '../components/ui/Alert';
import Select from '../components/ui/Select';
import Input from '../components/ui/Input';
import EmptyState from '../components/ui/EmptyState';
import Skeleton from '../components/ui/Skeleton';
import { StatusBadge } from '../components/ui/Badge';
import ConfirmDialog from '../components/ConfirmDialog';
import { CalendarIcon, RefreshIcon, SearchIcon, XIcon } from '../components/icons';
import { bookingService } from '../services/bookingService';
import { toApiError } from '../services/api';
import { useToast } from '../context/ToastContext';
import { formatDate, formatTimeRange } from '../utils/dateTime';

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'cancelled', label: 'Cancelled' },
];

export default function AdminBookingsPage() {
  const { showToast } = useToast();
  const [filters, setFilters] = useState({ status: '', search: '', date: '' });
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelTarget, setCancelTarget] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await bookingService.all({
        status: filters.status || undefined,
        search: filters.search.trim() || undefined,
        date: filters.date || undefined,
      });
      setBookings(data);
      setError('');
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [load]);

  const handleCancel = async (reason) => {
    try {
      await bookingService.cancel(cancelTarget.id, reason);
      showToast('Booking cancelled and the slot was released.');
      load();
    } catch (err) {
      showToast(toApiError(err).message, 'error');
      throw err;
    }
  };

  const confirmed = bookings.filter((booking) => booking.status === 'confirmed').length;

  return (
    <div>
      <PageHeader
        eyebrow="Administration"
        title="All bookings"
        description="Review every reservation, cancel conflicts and trace who booked what."
        actions={
          <Button variant="secondary" onClick={load}>
            <RefreshIcon className="h-4 w-4" />
            Refresh
          </Button>
        }
      />

      <Card className="mb-5 p-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="relative sm:col-span-1">
            <label htmlFor="booking-search" className="label">
              Search
            </label>
            <SearchIcon className="pointer-events-none absolute bottom-3 left-3 h-4 w-4 text-slate-400" />
            <input
              id="booking-search"
              type="search"
              value={filters.search}
              onChange={(event) => setFilters({ ...filters, search: event.target.value })}
              placeholder="Member, resource or purpose"
              className="h-10 w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-sm placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
            />
          </div>
          <Select
            label="Status"
            name="status"
            value={filters.status}
            onChange={(event) => setFilters({ ...filters, status: event.target.value })}
            options={STATUS_OPTIONS}
          />
          <Input
            label="Date"
            name="filter-date"
            type="date"
            value={filters.date}
            onChange={(event) => setFilters({ ...filters, date: event.target.value })}
          />
        </div>
        <p className="mt-3 text-xs text-ink-500">
          {bookings.length} booking{bookings.length === 1 ? '' : 's'} shown · {confirmed} confirmed
        </p>
      </Card>

      {error && (
        <Alert tone="error" className="mb-5">
          {error}
        </Alert>
      )}

      <Card className="overflow-hidden">
        {loading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-10 w-full" />
            ))}
          </div>
        ) : bookings.length === 0 ? (
          <EmptyState
            icon={CalendarIcon}
            title="No bookings match these filters"
            description="Clear the filters or wait for members to make reservations."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-sm">
              <thead className="border-b border-slate-200 bg-slate-50">
                <tr>
                  <th className="table-heading">Date &amp; time</th>
                  <th className="table-heading">Resource</th>
                  <th className="table-heading">Member</th>
                  <th className="table-heading">Purpose</th>
                  <th className="table-heading">Status</th>
                  <th className="table-heading text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((booking) => (
                  <tr key={booking.id} className="align-middle hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-medium text-ink-900">{formatDate(booking.date)}</p>
                      <p className="text-xs text-ink-500">
                        {formatTimeRange(booking.startTime, booking.endTime)}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-ink-900">{booking.resource?.name}</p>
                      <p className="text-xs text-ink-500">{booking.resource?.location}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-ink-900">{booking.user?.name}</p>
                      <p className="text-xs text-ink-500">{booking.user?.email}</p>
                    </td>
                    <td className="max-w-[220px] px-4 py-3">
                      <p className="line-clamp-2 text-ink-700">{booking.purpose}</p>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={booking.status} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          to={`/bookings/${booking.id}`}
                          className="rounded-lg px-2 py-1 text-sm font-semibold text-brand-600 hover:bg-brand-50"
                        >
                          View
                        </Link>
                        {booking.status === 'confirmed' && (
                          <Button
                            size="sm"
                            variant="dangerGhost"
                            onClick={() => setCancelTarget(booking)}
                          >
                            <XIcon className="h-4 w-4" />
                            Cancel
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleCancel}
        title="Cancel this booking?"
        description={
          cancelTarget
            ? `${cancelTarget.resource?.name} · ${cancelTarget.user?.name} · ${formatDate(cancelTarget.date)}, ${formatTimeRange(cancelTarget.startTime, cancelTarget.endTime)}`
            : ''
        }
        confirmLabel="Cancel booking"
        withReason
      />
    </div>
  );
}
