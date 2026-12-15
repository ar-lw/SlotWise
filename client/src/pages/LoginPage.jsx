import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AuthLayout from '../layouts/AuthLayout';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import Alert from '../components/ui/Alert';
import { useAuth } from '../context/AuthContext';
import { toApiError, fieldErrorsFrom } from '../services/api';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');

    const next = {};
    if (!form.email.trim()) next.email = 'Enter your email';
    if (!form.password) next.password = 'Enter your password';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSubmitting(true);
    try {
      const user = await login({ email: form.email.trim(), password: form.password });
      const fallback = user.role === 'admin' ? '/admin' : '/';
      navigate(location.state?.from || fallback, { replace: true });
    } catch (error) {
      const apiError = toApiError(error);
      setFormError(apiError.message);
      setErrors(fieldErrorsFrom(apiError));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout>
      <div className="surface p-7 sm:p-8">
        <h1 className="text-2xl font-semibold tracking-tight text-ink-900">Welcome back</h1>
        <p className="mt-1 text-sm text-ink-500">
          Sign in to book a hall, lab or meeting room.
        </p>

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4" aria-label="Sign in">
          {formError && <Alert tone="error">{formError}</Alert>}

          <Input
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={form.email}
            error={errors.email}
            placeholder="you@college.edu"
            onChange={(event) => setForm({ ...form, email: event.target.value })}
          />
          <Input
            label="Password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={form.password}
            error={errors.password}
            placeholder="••••••••"
            onChange={(event) => setForm({ ...form, password: event.target.value })}
          />

          <Button type="submit" className="w-full" size="lg" loading={submitting}>
            Sign in
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-ink-500">
          New to SlotWise?{' '}
          <Link to="/register" className="font-semibold text-brand-600 hover:text-brand-700">
            Create a member account
          </Link>
        </p>
      </div>

      <p className="mt-6 text-center text-xs text-ink-500">
        Administrator accounts are created with the seed script, not from this page.
      </p>
    </AuthLayout>
  );
}
