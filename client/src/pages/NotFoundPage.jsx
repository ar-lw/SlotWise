import { Link } from 'react-router-dom';
import Button from '../components/ui/Button';
import { LogoMark } from '../components/icons';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-6 text-center">
      <LogoMark className="h-12 w-12" />
      <p className="mt-6 text-sm font-semibold uppercase tracking-wide text-brand-600">404</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink-900">Page not found</h1>
      <p className="mt-2 max-w-sm text-sm text-ink-500">
        The page you asked for does not exist. It may have been moved or removed.
      </p>
      <Button as={Link} to="/" className="mt-6">
        Back to dashboard
      </Button>
    </div>
  );
}
