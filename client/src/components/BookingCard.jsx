import { Link } from 'react-router-dom';
import { StatusBadge } from './ui/Badge';
import { CalendarIcon, ClockIcon, PinIcon, ArrowRightIcon } from './icons';
import { formatDate, formatTimeRange } from '../utils/dateTime';

export default function BookingCard({ booking, actions }) {
  const isCancelled = booking.status === 'cancelled';

  return (
    <article className="surface flex h-full flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">
            {formatDate(booking.date)}
          </p>
          <h3 className="mt-1 text-base font-semibold text-ink-900">
            {booking.resource?.name || 'Resource removed'}
          </h3>
        </div>
        <StatusBadge status={booking.status} />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-ink-700">
        <span className="inline-flex items-center gap-1.5">
          <ClockIcon className="h-4 w-4 text-ink-500" />
          {formatTimeRange(booking.startTime, booking.endTime)}
        </span>
        {booking.resource?.location && (
          <span className="inline-flex items-center gap-1.5">
            <PinIcon className="h-4 w-4 text-ink-500" />
            {booking.resource.location}
          </span>
        )}
      </div>

      <p className="mt-3 line-clamp-2 text-sm text-ink-500">{booking.purpose}</p>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-5">
        <Link
          to={`/bookings/${booking.id}`}
          className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700"
        >
          Details
          <ArrowRightIcon className="h-4 w-4" />
        </Link>
        {!isCancelled && actions}
      </div>

      {isCancelled && booking.cancellationReason && (
        <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
          Reason: {booking.cancellationReason}
        </p>
      )}
    </article>
  );
}

export function UpcomingBookingRow({ booking }) {
  return (
    <Link
      to={`/bookings/${booking.id}`}
      className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white px-4 py-3.5 transition hover:border-brand-200 hover:bg-brand-50/40"
    >
      <span className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl bg-brand-50 text-brand-700">
        <CalendarIcon className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-ink-900">
          {booking.resource?.name || 'Resource'}
        </p>
        <p className="truncate text-xs text-ink-500">
          {formatDate(booking.date)} · {formatTimeRange(booking.startTime, booking.endTime)}
        </p>
      </div>
      <ArrowRightIcon className="h-4 w-4 shrink-0 text-ink-500" />
    </Link>
  );
}
