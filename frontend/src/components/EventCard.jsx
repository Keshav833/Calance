import {
  CATEGORY_STYLES,
  formatDateTime,
  formatPrice,
  hasStarted,
  seatLabel,
} from "../utils/format";

const CATEGORY_ICONS = {
  concert: (
    <path d="M9 18V5l12-2v13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
  ),
  conference: (
    <path d="M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09a1.65 1.65 0 00-1-1.51 1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09a1.65 1.65 0 001.51-1 1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33h.01a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51h.01a1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82v.01a1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
  ),
  sports: (
    <path d="M8 21h8m-4-4v4M7 4h10v5a5 5 0 01-10 0V4zM7 6H4a1 1 0 00-1 1c0 2 1.5 3.5 4 3.5M17 6h3a1 1 0 011 1c0 2-1.5 3.5-4 3.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
  ),
  theatre: (
    <path d="M4 5h16M4 9h16M4 13h10M4 17h7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  ),
};

const PinIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
    <path d="M12 21s-7-5.1-7-11a7 7 0 1114 0c0 5.9-7 11-7 11z" stroke="currentColor" strokeWidth="1.8" />
    <circle cx="12" cy="10" r="2.5" stroke="currentColor" strokeWidth="1.8" />
  </svg>
);

const CalIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
    <rect x="3" y="5" width="18" height="16" rx="2" stroke="currentColor" strokeWidth="1.8" />
    <path d="M8 3v4M16 3v4M3 10h18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const seatsBadge = (n) => {
  if (n === 0) return "bg-status-muted text-on-status-muted";
  if (n <= 12) return "bg-status-warm text-on-status-warm";
  return "bg-status-neutral text-on-status-neutral";
};

export default function EventCard({ event, onBook }) {
  const soldOut = event.seats_available === 0;
  const started = hasStarted(event.starts_at);
  const disabled = soldOut || started;
  const reason = soldOut ? "Sold out" : started ? "Event already started" : "";
  const catStyle = CATEGORY_STYLES[event.category] ?? "bg-surface-elevated text-on-surface-variant";

  return (
    <article className="event-card flex h-full flex-col overflow-hidden rounded-md border border-outline-variant bg-surface-container transition-colors hover:border-outline">
      <div className={`flex h-40 w-full shrink-0 items-center justify-center ${catStyle}`} aria-hidden="true">
        <svg width="56" height="56" viewBox="0 0 24 24" className="opacity-80">
          {CATEGORY_ICONS[event.category] ?? CATEGORY_ICONS.concert}
        </svg>
      </div>
      <div className="relative z-10 -mt-3 flex flex-1 flex-col px-5 pb-5 pt-2">
        <header className="mb-4 flex items-center justify-between gap-2">
          <span className={`inline-flex items-center rounded-full px-3 py-1 font-label text-label-md capitalize ${catStyle}`}>
            {event.category}
          </span>
          <span role="status" className={`inline-flex items-center rounded-full px-3 py-1 font-label text-label-md tabular-nums ${seatsBadge(event.seats_available)}`}>
            {seatLabel(event.seats_available)}
          </span>
        </header>
        <div className="mb-5 flex flex-col gap-1.5">
          <h3 className="line-clamp-2 font-title text-title-lg text-on-surface">{event.name}</h3>
          <div className="flex items-center gap-1.5 font-body text-body-sm text-on-surface-variant">
            <PinIcon />
            <span>{event.venue}</span>
          </div>
          <div className="flex items-center gap-1.5 font-body text-body-sm tabular-nums text-on-surface-variant">
            <CalIcon />
            <span>{formatDateTime(event.starts_at)}</span>
          </div>
        </div>
        <footer className="mt-auto flex items-center justify-between gap-4 border-t border-outline-variant pt-4">
          <span className={`font-title text-title-lg tabular-nums ${soldOut ? "text-on-surface-variant" : "text-on-surface"}`}>
            {formatPrice(event.price)}
          </span>
          <button
            type="button"
            onClick={() => onBook?.(event)}
            disabled={disabled}
            className={
              disabled
                ? "inline-flex cursor-not-allowed items-center justify-center rounded border border-outline-variant bg-disabled-surface px-4 py-1.5 font-label text-label-lg text-on-disabled-surface"
                : "inline-flex items-center justify-center rounded border border-primary-outline bg-primary-subtle px-4 py-1.5 font-label text-label-lg text-primary transition-colors hover:border-primary hover:bg-primary-subtle-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            }
          >
            Book Tickets
          </button>
        </footer>
        {disabled && reason && (
          <p className="mt-2 text-center font-body text-label-sm text-on-surface-variant">{reason}</p>
        )}
      </div>
    </article>
  );
}
