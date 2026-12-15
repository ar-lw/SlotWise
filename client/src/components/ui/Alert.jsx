import { AlertIcon, CheckIcon, InfoIcon } from '../icons';

const styles = {
  error: {
    wrapper: 'bg-red-50 text-red-800 ring-red-100',
    icon: AlertIcon,
  },
  success: {
    wrapper: 'bg-emerald-50 text-emerald-800 ring-emerald-100',
    icon: CheckIcon,
  },
  info: {
    wrapper: 'bg-brand-50 text-brand-900 ring-brand-100',
    icon: InfoIcon,
  },
  warning: {
    wrapper: 'bg-amber-50 text-amber-900 ring-amber-100',
    icon: AlertIcon,
  },
};

/**
 * Inline message block used for form errors, success confirmations and hints.
 * `role="alert"` makes assistive technology announce it.
 */
export default function Alert({ tone = 'info', title, children, className = '' }) {
  const style = styles[tone] || styles.info;
  const Icon = style.icon;

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex gap-3 rounded-xl p-3.5 text-sm ring-1 ring-inset ${style.wrapper} ${className}`}
    >
      <Icon className="mt-0.5 h-[18px] w-[18px] shrink-0" />
      <div className="min-w-0">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={title ? 'mt-0.5' : ''}>{children}</div>}
      </div>
    </div>
  );
}
