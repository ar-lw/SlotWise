import { Link } from 'react-router-dom';
import { LogoMark, CalendarIcon, ShieldIcon, ClockIcon } from '../components/icons';

const highlights = [
  {
    icon: CalendarIcon,
    title: 'No double bookings',
    text: 'Every request is checked on the server before it is confirmed.',
  },
  {
    icon: ClockIcon,
    title: 'See real availability',
    text: 'Pick a resource and a day, then choose a free slot instantly.',
  },
  {
    icon: ShieldIcon,
    title: 'Clear ownership',
    text: 'Members manage their bookings; admins oversee every resource.',
  },
];

/** Split-screen layout shared by the login and registration pages. */
export default function AuthLayout({ children }) {
  return (
    <div className="min-h-screen bg-white lg:grid lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel */}
      <aside className="relative hidden overflow-hidden bg-ink-900 px-12 py-14 text-white lg:flex lg:flex-col lg:justify-between">
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand-500/25 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-brand-400/10 blur-3xl"
          aria-hidden="true"
        />

        <Link to="/" className="relative flex items-center gap-3">
          <LogoMark className="h-10 w-10" />
          <span className="text-lg font-semibold tracking-tight">SlotWise</span>
        </Link>

        <div className="relative max-w-md">
          <p className="mb-4 inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-brand-200">
            Campus resource booking
          </p>
          <h1 className="text-3xl font-semibold leading-tight tracking-tight">
            One place for every hall, lab and projector on campus.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-slate-300">
            SlotWise replaces paper registers and group chats with a single, reliable
            booking system.
          </p>

          <ul className="mt-10 space-y-5">
            {highlights.map((item) => (
              <li key={item.title} className="flex gap-3">
                <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-brand-200">
                  <item.icon className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold">{item.title}</p>
                  <p className="mt-0.5 text-sm text-slate-400">{item.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-slate-400">
          Conflict detection runs on the server. The browser is never the final authority.
        </p>
      </aside>

      {/* Form panel */}
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <Link to="/" className="mb-8 flex items-center gap-2.5 lg:hidden">
            <LogoMark />
            <span className="text-lg font-semibold tracking-tight text-ink-900">SlotWise</span>
          </Link>
          {children}
        </div>
      </main>
    </div>
  );
}
