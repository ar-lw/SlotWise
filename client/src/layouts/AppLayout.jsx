import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LogoMark,
  GridIcon,
  BuildingIcon,
  CalendarIcon,
  PlusIcon,
  LogoutIcon,
  MenuIcon,
  XIcon,
} from '../components/icons';
import Button from '../components/ui/Button';

const memberNav = [
  { to: '/', label: 'Dashboard', icon: GridIcon, end: true },
  { to: '/resources', label: 'Browse resources', icon: BuildingIcon },
  { to: '/bookings', label: 'My bookings', icon: CalendarIcon },
];

const adminNav = [
  { to: '/admin', label: 'Dashboard', icon: GridIcon, end: true },
  { to: '/admin/resources', label: 'Resources', icon: BuildingIcon },
  { to: '/admin/bookings', label: 'All bookings', icon: CalendarIcon },
  { to: '/resources', label: 'Member view', icon: GridIcon },
];

/** Signed-in shell: sidebar navigation, top bar and the page container. */
export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Close the mobile drawer after navigation.
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const nav = user?.role === 'admin' ? adminNav : memberNav;
  const initials = (user?.name || '?')
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-5 py-5">
        <Link to={user?.role === 'admin' ? '/admin' : '/'} className="flex items-center gap-2.5">
          <LogoMark />
          <span className="text-lg font-semibold tracking-tight text-ink-900">SlotWise</span>
        </Link>
        <button
          type="button"
          className="rounded-lg p-1.5 text-ink-500 hover:bg-slate-100 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-label="Close menu"
        >
          <XIcon className="h-5 w-5" />
        </button>
      </div>

      <div className="px-4">
        <Link to="/resources" className="block">
          <Button className="w-full" size="md">
            <PlusIcon className="h-4 w-4" />
            New booking
          </Button>
        </Link>
      </div>

      <nav className="mt-6 flex-1 space-y-1 px-3" aria-label="Main navigation">
        <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wide text-ink-500">
          {user?.role === 'admin' ? 'Administration' : 'Workspace'}
        </p>
        {nav.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-brand-50 text-brand-700'
                  : 'text-ink-700 hover:bg-slate-100 hover:text-ink-900'
              }`
            }
          >
            <item.icon className="h-[18px] w-[18px]" />
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-slate-200 p-4">
        <div className="flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-600 text-sm font-semibold text-white">
            {initials}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-ink-900">{user?.name}</p>
            <p className="truncate text-xs capitalize text-ink-500">{user?.role}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="mt-2 flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-ink-700 transition hover:bg-slate-100"
        >
          <LogoutIcon className="h-[18px] w-[18px]" />
          Log out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-slate-200 bg-white lg:block">
        {sidebar}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-ink-900/40"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative h-full w-72 max-w-[85%] border-r border-slate-200 bg-white shadow-lift">
            {sidebar}
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/85 px-4 backdrop-blur sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="rounded-lg p-2 text-ink-700 hover:bg-slate-100 lg:hidden"
            aria-label="Open menu"
          >
            <MenuIcon className="h-5 w-5" />
          </button>

          <div className="flex min-w-0 flex-1 items-center gap-2">
            <span className="hidden text-sm font-medium text-ink-500 sm:inline">
              {user?.role === 'admin' ? 'Admin workspace' : 'Member workspace'}
            </span>
          </div>

          <Link
            to="/bookings"
            className="hidden text-sm font-medium text-ink-700 hover:text-brand-700 sm:block"
          >
            My bookings
          </Link>
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ink-900 text-xs font-semibold text-white">
            {initials}
          </span>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
