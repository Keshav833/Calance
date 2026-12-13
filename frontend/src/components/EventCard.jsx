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

export default function EventCard({ event, onBook }) {
  const soldOut = event.seats_available === 0;
  const started = hasStarted(event.starts_at);
  const disabled = soldOut || started;
  const reason = soldOut ? "Sold out" : started ? "Event already started" : "";
  const catStyle = CATEGORY_STYLES[event.category] ?? "bg-surface-elevated text-on-surface-variant";

  return (
    <article className="flex flex-col overflow-hidden rounded-md border border-outline-variant bg-surface-container transition-colors hover:border-outline">
      <div className={`flex h-40 w-full items-center justify-center ${catStyle}`} aria-hidden="true">
        <svg width="56" height="56" viewBox="0 0 24 24" className="opacity-80">
          {CATEGORY_ICONS[event.category] ?? CATEGORY_ICONS.concert}
        </svg>
      </div>
      <div className="flex flex-1 flex-col p-5">
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-headline text-title-lg text-on-surface">{event.name}</h3>
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 font-label text-label-sm capitalize ${
            CATEGORY_STYLES[event.category] ?? "bg-surface-elevated text-on-surface-variant"
          }`}
        >
          {event.category}
        </span>
      </div>
      <p className="mt-1 font-body text-body-sm text-on-surface-variant">{event.venue}</p>
      <p className="mt-1 font-body text-body-sm text-on-surface-variant">{formatDateTime(event.starts_at)}</p>
      <div className="mt-4 flex items-center justify-between">
        <span className="font-headline text-title-lg text-on-surface">
          {formatPrice(event.price)}
        </span>
        <span className={`font-body text-body-sm ${soldOut ? "text-error" : "text-on-surface-variant"}`}>
          {seatLabel(event.seats_available)}
        </span>
      </div>
      <button
        type="button"
        onClick={() => onBook?.(event)}
        disabled={disabled}
        className="mt-4 w-full rounded-md bg-primary px-4 py-2 font-label text-label-lg text-on-primary hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface-container disabled:cursor-not-allowed disabled:opacity-60"
      >
        Book tickets
      </button>
      {disabled && (
        <p className="mt-2 text-center font-body text-label-sm text-on-surface-variant">{reason}</p>
      )}
      </div>
    </article>
  );
}
