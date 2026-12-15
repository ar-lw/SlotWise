import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../layouts/AuthLayout';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import Alert from '../components/ui/Alert';
import { useAuth } from '../context/AuthContext';
import { toApiError, fieldErrorsFrom } from '../services/api';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');

    const next = {};
    if (form.name.trim().length < 2) next.name = 'Enter your full name';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
      next.email = 'Enter a valid email address';
    if (form.password.length < 8) next.password = 'Use at least 8 characters';
    else if (!/[A-Za-z]/.test(form.password) || !/\d/.test(form.password))
      next.password = 'Include both letters and numbers';
    if (form.confirm !== form.password) next.confirm = 'Passwords do not match';

    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSubmitting(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      });
      navigate('/', { replace: true });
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
        <h1 className="text-2xl font-semibold tracking-tight text-ink-900">Create your account</h1>
        <p className="mt-1 text-sm text-ink-500">
          Members can browse resources and reserve free time slots.
        </p>

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4" aria-label="Create account">
          {formError && <Alert tone="error">{formError}</Alert>}

          <Input
            label="Full name"
            name="name"
            autoComplete="name"
            required
            value={form.name}
            error={errors.name}
            placeholder="Aarav Sharma"
            onChange={(event) => setForm({ ...form, name: event.target.value })}
          />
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
            autoComplete="new-password"
            required
            value={form.password}
            error={errors.password}
            hint="At least 8 characters, with letters and numbers."
            onChange={(event) => setForm({ ...form, password: event.target.value })}
          />
          <Input
            label="Confirm password"
            name="confirm"
            type="password"
            autoComplete="new-password"
            required
            value={form.confirm}
            error={errors.confirm}
            onChange={(event) => setForm({ ...form, confirm: event.target.value })}
          />

          <Button type="submit" className="w-full" size="lg" loading={submitting}>
            Create account
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-ink-500">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-700">
            Sign in
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
