import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import PageHeader from '../components/ui/PageHeader';
import StatCard from '../components/ui/StatCard';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Alert from '../components/ui/Alert';
import EmptyState from '../components/ui/EmptyState';
import Skeleton from '../components/ui/Skeleton';
import BookingCard from '../components/BookingCard';
import { CalendarIcon, CheckIcon, ClockIcon, SearchIcon, BuildingIcon, XIcon } from '../components/icons';
import { useAuth } from '../context/AuthContext';
import { bookingService } from '../services/bookingService';
import { toApiError } from '../services/api';
import { formatDateShort } from '../utils/dateTime';

export default function MemberDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    bookingService
      .myStats()
      .then((data) => {
        if (!cancelled) {
          setStats(data);
          setError('');
        }
      })
      .catch((err) => {
        if (!cancelled) setError(toApiError(err).message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSearch = (event) => {
    event.preventDefault();
    navigate(search.trim() ? `/resources?search=${encodeURIComponent(search.trim())}` : '/resources');
  };

  const totals = stats?.totals || { bookings: 0, upcoming: 0, completed: 0, cancelled: 0 };
  const firstName = user?.name?.split(' ')[0] || 'there';

  return (
    <div>
      <PageHeader
        eyebrow="Member workspace"
        title={`Hello, ${firstName}`}
        description="Check what is coming up and reserve a free slot in a few clicks."
        actions={
          <Button as={Link} to="/resources">
            <BuildingIcon className="h-4 w-4" />
            Browse resources
          </Button>
        }
      />

      {error && (
        <Alert tone="error" className="mb-6">
          {error}
        </Alert>
      )}

      {/* Quick search */}
      <Card className="mb-6 overflow-hidden bg-gradient-to-br from-brand-600 to-brand-800 p-6 text-white sm:p-7">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-semibold">Find a free room for your next session</h2>
            <p className="mt-1 max-w-xl text-sm text-brand-100">
              Search by name or location. Availability is checked against confirmed bookings only.
            </p>
          </div>
          <form onSubmit={handleSearch} className="flex w-full max-w-md gap-2" role="search">
            <div className="relative flex-1">
              <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                name="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Seminar hall, projector, library…"
                aria-label="Search resources"
                className="h-11 w-full rounded-xl border border-white/20 bg-white/95 pl-9 pr-3 text-sm text-ink-900 placeholder:text-slate-400 focus:border-white focus:outline-none"
              />
            </div>
            <Button type="submit" variant="secondary" size="lg" className="border-transparent">
              Search
            </Button>
          </form>
        </div>
      </Card>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, index) => (
            <Card key={index} className="p-5">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="mt-4 h-8 w-12" />
            </Card>
          ))
        ) : (
          <>
            <StatCard label="Total bookings" value={totals.bookings} icon={CalendarIcon} hint="All time" />
            <StatCard
              label="Upcoming"
              value={totals.upcoming}
              icon={ClockIcon}
              tone="emerald"
              hint="Still ahead"
            />
            <StatCard label="Completed" value={totals.completed} icon={CheckIcon} tone="slate" hint="Finished" />
            <StatCard label="Cancelled" value={totals.cancelled} icon={XIcon} tone="amber" hint="Released slots" />
          </>
        )}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        {/* Upcoming */}
        <section aria-labelledby="upcoming-heading">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="upcoming-heading" className="text-base font-semibold text-ink-900">
              Upcoming reservations
            </h2>
            <Link to="/bookings" className="text-sm font-semibold text-brand-600 hover:text-brand-700">
              View all
            </Link>
          </div>

          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <Card className="h-40 animate-pulse bg-slate-100" />
              <Card className="h-40 animate-pulse bg-slate-100" />
            </div>
          ) : stats.upcomingBookings.length === 0 ? (
            <Card>
              <EmptyState
                icon={CalendarIcon}
                title="No upcoming bookings"
                description="Reserve a resource and it will appear here with its date and time."
                action={
                  <Button as={Link} to="/resources">
                    Find a resource
                  </Button>
                }
              />
            </Card>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {stats.upcomingBookings.slice(0, 4).map((booking) => (
                <BookingCard key={booking.id} booking={booking} />
              ))}
            </div>
          )}
        </section>

        {/* Recent activity */}
        <section aria-labelledby="recent-heading">
          <h2 id="recent-heading" className="mb-3 text-base font-semibold text-ink-900">
            Recent activity
          </h2>
          <Card className="divide-y divide-slate-100">
            {loading ? (
              <div className="space-y-3 p-5">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-4 w-44" />
              </div>
            ) : stats.recentBookings.length === 0 ? (
              <p className="p-5 text-sm text-ink-500">
                Completed and cancelled bookings will show up here.
              </p>
            ) : (
              stats.recentBookings.map((booking) => (
                <Link
                  key={booking.id}
                  to={`/bookings/${booking.id}`}
                  className="flex items-center justify-between gap-3 px-5 py-3.5 transition hover:bg-slate-50"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink-900">
                      {booking.resource?.name}
                    </p>
                    <p className="text-xs text-ink-500">
                      {formatDateShort(booking.date)} · {booking.startTime}–{booking.endTime}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                      booking.status === 'cancelled'
                        ? 'bg-red-50 text-red-700'
                        : 'bg-slate-100 text-ink-700'
                    }`}
                  >
                    {booking.status === 'cancelled' ? 'Cancelled' : 'Completed'}
                  </span>
                </Link>
              ))
            )}
          </Card>
        </section>
      </div>
    </div>
  );
}
