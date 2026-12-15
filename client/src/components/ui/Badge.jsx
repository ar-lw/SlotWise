const tones = {
  neutral: 'bg-slate-100 text-ink-700 ring-slate-200',
  brand: 'bg-brand-50 text-brand-700 ring-brand-100',
  success: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
  danger: 'bg-red-50 text-red-700 ring-red-100',
  warning: 'bg-amber-50 text-amber-700 ring-amber-100',
};

export default function Badge({ tone = 'neutral', className = '', children }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function StatusBadge({ status }) {
  return (
    <Badge tone={status === 'confirmed' ? 'success' : 'danger'}>
      {status === 'confirmed' ? 'Confirmed' : 'Cancelled'}
    </Badge>
  );
}
