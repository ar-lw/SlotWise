import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/ui/PageHeader';
import StatCard from '../components/ui/StatCard';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Alert from '../components/ui/Alert';
import EmptyState from '../components/ui/EmptyState';
import Skeleton from '../components/ui/Skeleton';
import { StatusBadge } from '../components/ui/Badge';
import {
  BuildingIcon,
  CalendarIcon,
  ClockIcon,
  PlusIcon,
  UsersIcon,
  CheckIcon,
  ArrowRightIcon,
} from '../components/icons';
import { bookingService } from '../services/bookingService';
import { toApiError } from '../services/api';
import { formatDateShort, formatTimeRange } from '../utils/dateTime';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    bookingService
      .adminStats()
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

  const totals = stats?.totals || {};

  return (
    <div>
      <PageHeader
        eyebrow="Administration"
        title="Operations overview"
        description="Resource inventory, booking volume and the latest reservations in one place."
        actions={
          <>
            <Button as={Link} to="/admin/resources" variant="secondary">
              <BuildingIcon className="h-4 w-4" />
              Manage resources
            </Button>
            <Button as={Link} to="/admin/bookings">
              <CalendarIcon className="h-4 w-4" />
              All bookings
            </Button>
          </>
        }
      />

      {error && (
        <Alert tone="error" className="mb-6">
          {error}
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, index) => (
            <Card key={index} className="p-5">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="mt-4 h-8 w-14" />
            </Card>
          ))
        ) : (
          <>
            <StatCard
              label="Total resources"
              value={totals.resources ?? 0}
              hint={`${totals.activeResources ?? 0} active · ${totals.inactiveResources ?? 0} inactive`}
              icon={BuildingIcon}
            />
            <StatCard
              label="Total bookings"
              value={totals.bookings ?? 0}
              hint={`${totals.cancelledBookings ?? 0} cancelled`}
              icon={CalendarIcon}
              tone="slate"
            />
            <StatCard
              label="Upcoming bookings"
              value={totals.upcomingBookings ?? 0}
              hint="Confirmed and still ahead"
              icon={ClockIcon}
              tone="emerald"
            />
            <StatCard
              label="Members"
              value={totals.members ?? 0}
              hint={`${totals.todayBookings ?? 0} bookings today`}
              icon={UsersIcon}
              tone="amber"
            />
          </>
        )}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <section aria-labelledby="recent-activity">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="recent-activity" className="text-base font-semibold text-ink-900">
              Recent booking activity
            </h2>
            <Link to="/admin/bookings" className="text-sm font-semibold text-brand-600 hover:text-brand-700">
              Open list
            </Link>
          </div>

          <Card className="overflow-hidden">
            {loading ? (
              <div className="space-y-3 p-5">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            ) : stats.recentBookings.length === 0 ? (
              <EmptyState
                icon={CalendarIcon}
                title="No bookings yet"
                description="When members reserve resources, the newest requests appear here."
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {stats.recentBookings.map((booking) => (
                  <li key={booking.id}>
                    <Link
                      to={`/bookings/${booking.id}`}
                      className="flex items-center justify-between gap-3 px-5 py-3.5 transition hover:bg-slate-50"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink-900">
                          {booking.resource?.name || 'Resource'} · {booking.user?.name}
                        </p>
                        <p className="text-xs text-ink-500">
                          {formatDateShort(booking.date)} · {formatTimeRange(booking.startTime, booking.endTime)}
                        </p>
                      </div>
                      <StatusBadge status={booking.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </section>

        <section aria-labelledby="top-resources">
          <h2 id="top-resources" className="mb-3 text-base font-semibold text-ink-900">
            Most booked resources
          </h2>
          <Card className="p-5">
            {loading ? (
              <div className="space-y-3">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-4/5" />
                <Skeleton className="h-4 w-3/5" />
              </div>
            ) : stats.topResources.length === 0 ? (
              <p className="text-sm text-ink-500">No confirmed bookings to rank yet.</p>
            ) : (
              <ol className="space-y-4">
                {stats.topResources.map((item, index) => (
                  <li key={item.resourceId} className="flex items-center gap-3">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-xs font-semibold text-ink-700">
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink-900">{item.name || 'Removed resource'}</p>
                      <p className="text-xs text-ink-500">{item.category}</p>
                    </div>
                    <span className="text-sm font-semibold text-ink-900">{item.bookings}</span>
                  </li>
                ))}
              </ol>
            )}
          </Card>

          <Card className="mt-4 p-5">
            <h3 className="text-sm font-semibold text-ink-900">Quick actions</h3>
            <div className="mt-3 space-y-2">
              <Button as={Link} to="/admin/resources" className="w-full justify-start" variant="secondary">
                <PlusIcon className="h-4 w-4" />
                Add or edit resources
              </Button>
              <Button as={Link} to="/admin/bookings" className="w-full justify-start" variant="secondary">
                <CheckIcon className="h-4 w-4" />
                Review all bookings
              </Button>
              <Button as={Link} to="/resources" className="w-full justify-start" variant="ghost">
                Browse as a member
                <ArrowRightIcon className="ml-auto h-4 w-4" />
              </Button>
            </div>
          </Card>
        </section>
      </div>
    </div>
  );
}
