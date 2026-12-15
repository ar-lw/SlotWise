/**
 * Visual day view: one tile per 30 minute slot.
 *
 * Colours tell the story at a glance:
 *  - available (white, clickable)
 *  - booked    (red tint, disabled)
 *  - past      (grey, disabled)
 * Clicking a free slot selects that start time for the booking form.
 */
export default function AvailabilityGrid({ slots = [], onSelectSlot, selectedStart, loading }) {
  if (loading) {
    return (
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-5">
        {Array.from({ length: 10 }).map((_, index) => (
          <div key={index} className="h-14 animate-pulse rounded-xl bg-slate-100" />
        ))}
      </div>
    );
  }

  if (slots.length === 0) {
    return <p className="text-sm text-ink-500">No slots can be shown for this day.</p>;
  }

  const statusStyles = {
    available:
      'border-slate-200 bg-white text-ink-700 hover:border-brand-400 hover:bg-brand-50 hover:text-brand-700',
    booked: 'border-red-100 bg-red-50 text-red-700 cursor-not-allowed',
    past: 'border-slate-100 bg-slate-50 text-slate-400 cursor-not-allowed',
    closed: 'border-slate-100 bg-slate-50 text-slate-400 cursor-not-allowed',
  };

  const statusLabel = {
    available: 'available',
    booked: 'booked',
    past: 'in the past',
    closed: 'closed',
  };

  return (
    <div>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-5">
        {slots.map((slot) => {
          const selected = selectedStart === slot.startTime;
          const disabled = slot.status !== 'available';
          return (
            <button
              key={slot.startTime}
              type="button"
              disabled={disabled}
              onClick={() => onSelectSlot?.(slot)}
              aria-label={`${slot.startTime} to ${slot.endTime} is ${statusLabel[slot.status]}`}
              className={`flex h-14 flex-col items-center justify-center rounded-xl border text-sm font-semibold transition
                ${statusStyles[slot.status]}
                ${selected ? '!border-brand-500 !bg-brand-600 !text-white ring-2 ring-brand-100' : ''}`}
            >
              <span>{slot.startTime}</span>
              <span
                className={`mt-0.5 text-[10px] font-medium uppercase tracking-wide ${
                  selected ? 'text-brand-100' : 'opacity-70'
                }`}
              >
                {slot.status === 'available' ? `${slot.endTime}` : statusLabel[slot.status]}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-ink-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border border-slate-200 bg-white" /> Available
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border border-red-100 bg-red-50" /> Booked
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border border-slate-100 bg-slate-100" /> Past or closed
        </span>
      </div>
    </div>
  );
}
