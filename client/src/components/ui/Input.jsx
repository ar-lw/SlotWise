import { useId } from 'react';

/**
 * Text input with a label, hint and error message.
 * The error is announced politely for screen readers.
 */
export default function Input({
  label,
  error,
  hint,
  id,
  className = '',
  required,
  ...props
}) {
  const autoId = useId();
  const inputId = id || props.name || autoId;

  return (
    <div className={className}>
      {label && (
        <label className="label" htmlFor={inputId}>
          {label}
          {required && <span className="ml-0.5 text-brand-600">*</span>}
        </label>
      )}
      <input
        id={inputId}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined}
        className={`h-10 w-full rounded-xl border bg-white px-3 text-sm text-ink-900 placeholder:text-slate-400
          transition focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100
          ${error ? 'border-red-400' : 'border-slate-300'}`}
        {...props}
      />
      {error && (
        <p id={`${inputId}-error`} role="alert" className="mt-1.5 text-xs font-medium text-red-600">
          {error}
        </p>
      )}
      {!error && hint && (
        <p id={`${inputId}-hint`} className="mt-1.5 text-xs text-ink-500">
          {hint}
        </p>
      )}
    </div>
  );
}
