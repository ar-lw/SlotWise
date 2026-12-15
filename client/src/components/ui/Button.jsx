import Spinner from './Spinner';

const variants = {
  primary:
    'bg-brand-600 text-white hover:bg-brand-700 active:bg-brand-800 shadow-sm disabled:bg-brand-300',
  secondary:
    'bg-white text-ink-800 border border-slate-300 hover:bg-slate-50 active:bg-slate-100 disabled:text-slate-400',
  ghost: 'text-ink-700 hover:bg-slate-100 disabled:text-slate-400',
  danger: 'bg-red-600 text-white hover:bg-red-700 shadow-sm disabled:bg-red-300',
  dangerGhost: 'text-red-600 hover:bg-red-50 disabled:text-red-300',
};

const sizes = {
  sm: 'h-9 px-3 text-sm gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-11 px-5 text-sm gap-2',
};

/**
 * One button component for the whole app.
 * variant: primary | secondary | ghost | danger | dangerGhost
 */
export default function Button({
  as: Component = 'button',
  variant = 'primary',
  size = 'md',
  loading = false,
  className = '',
  children,
  disabled,
  type,
  ...props
}) {
  const isButton = Component === 'button';
  return (
    <Component
      {...(isButton ? { type: type || 'button' } : {})}
      className={`inline-flex items-center justify-center rounded-xl font-semibold transition
        disabled:cursor-not-allowed ${variants[variant]} ${sizes[size]} ${className}`}
      disabled={isButton ? disabled || loading : undefined}
      {...props}
    >
      {loading && <Spinner className="h-4 w-4" />}
      {children}
    </Component>
  );
}
