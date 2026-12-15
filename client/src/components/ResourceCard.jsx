import { Link } from 'react-router-dom';
import Badge from './ui/Badge';
import { BuildingIcon, ClockIcon, PinIcon, UsersIcon, ArrowRightIcon } from './icons';
import { formatTimeRange } from '../utils/dateTime';

export default function ResourceCard({ resource }) {
  return (
    <article className="surface group flex h-full flex-col p-5 transition hover:-translate-y-0.5 hover:shadow-lift">
      <div className="flex items-start justify-between gap-3">
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
          <BuildingIcon className="h-5 w-5" />
        </span>
        <Badge tone="brand">{resource.category}</Badge>
      </div>

      <h3 className="mt-4 text-base font-semibold text-ink-900">{resource.name}</h3>
      <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-ink-500">
        {resource.description}
      </p>

      <dl className="mt-4 space-y-2 text-sm text-ink-700">
        <div className="flex items-center gap-2">
          <PinIcon className="h-4 w-4 text-ink-500" />
          <dt className="sr-only">Location</dt>
          <dd className="truncate">{resource.location}</dd>
        </div>
        <div className="flex items-center gap-2">
          <UsersIcon className="h-4 w-4 text-ink-500" />
          <dt className="sr-only">Capacity</dt>
          <dd>Seats {resource.capacity}</dd>
        </div>
        <div className="flex items-center gap-2">
          <ClockIcon className="h-4 w-4 text-ink-500" />
          <dt className="sr-only">Operating hours</dt>
          <dd>{formatTimeRange(resource.openTime, resource.closeTime)}</dd>
        </div>
      </dl>

      <div className="mt-auto flex items-center justify-between gap-3 pt-5">
        <span className="text-xs font-medium text-ink-500">
          {resource.upcomingBookings > 0
            ? `${resource.upcomingBookings} upcoming booking${resource.upcomingBookings === 1 ? '' : 's'}`
            : 'No upcoming bookings'}
        </span>
        <Link
          to={`/resources/${resource.id}`}
          className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700"
        >
          Availability
          <ArrowRightIcon className="h-4 w-4 transition group-hover:translate-x-0.5" />
        </Link>
      </div>
    </article>
  );
}
