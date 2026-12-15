import { useId } from 'react';

export default function Textarea({
  label,
  error,
  hint,
  rows = 3,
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
      <textarea
        id={inputId}
        rows={rows}
        aria-invalid={Boolean(error)}
        className={`w-full rounded-xl border bg-white px-3 py-2 text-sm text-ink-900 placeholder:text-slate-400
          transition focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100
          ${error ? 'border-red-400' : 'border-slate-300'}`}
        {...props}
      />
      {error && (
        <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
          {error}
        </p>
      )}
      {!error && hint && <p className="mt-1.5 text-xs text-ink-500">{hint}</p>}
    </div>
  );
}
