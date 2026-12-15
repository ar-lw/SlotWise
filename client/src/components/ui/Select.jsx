import { useId } from 'react';

export default function Select({
  label,
  error,
  hint,
  options = [],
  id,
  className = '',
  required,
  children,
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
      <select
        id={inputId}
        aria-invalid={Boolean(error)}
        className={`h-10 w-full rounded-xl border bg-white px-3 text-sm text-ink-900 transition
          focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100
          ${error ? 'border-red-400' : 'border-slate-300'}`}
        {...props}
      >
        {children ||
          options.map((option) => {
            const value = typeof option === 'string' ? option : option.value;
            const label = typeof option === 'string' ? option : option.label;
            return (
              <option key={value} value={value}>
                {label}
              </option>
            );
          })}
      </select>
      {error && (
        <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
          {error}
        </p>
      )}
      {!error && hint && <p className="mt-1.5 text-xs text-ink-500">{hint}</p>}
    </div>
  );
}
