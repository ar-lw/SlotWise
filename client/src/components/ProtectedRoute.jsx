import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Spinner from './ui/Spinner';

/** Full-page loading state while the session is restored. */
export function FullPageLoader({ label = 'Loading SlotWise' }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 text-ink-500">
      <div className="flex flex-col items-center gap-3">
        <Spinner className="h-8 w-8 text-brand-600" />
        <p className="text-sm font-medium">{label}</p>
      </div>
    </div>
  );
}

/**
 * Client-side route guard. This improves the UX; the API enforces the real
 * permissions on every request.
 */
export default function ProtectedRoute({ children, roles }) {
  const { user, initializing } = useAuth();
  const location = useLocation();

  if (initializing) return <FullPageLoader />;

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/'} replace />;
  }

  return children;
}
