import {
  CATEGORY_STYLES,
  formatDateTime,
  formatPrice,
  hasStarted,
  seatLabel,
} from "../utils/format";

export const CATEGORY_IMAGES = {
  concert:
    "https://user73965.na.imgto.link/public/20261213/104f3e3c6dc4bd147cc0190e-images-2.avif",
  conference:
    "https://user73965.na.imgto.link/public/20261213/c635312786df38ca34513d37-360-f-460085365-rx2qsv6zxhyabepzi5az8yakrqgekgct.avif",
  sports:
    "https://user73965.na.imgto.link/public/20261213/cd10f5bae25f172a33fec1e9-pngtree-full-stadium-view-of-a-cricket-match-at-dusk-image-16473369.avif",
  theatre:
    "https://user73965.na.imgto.link/public/20261213/9f282b2488d98ede8eaadaa8-360-f-689499531-meyei1vvavgyqrzz0s3jxkq9vxzgyzqh.avif",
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
      <div className="relative h-40 w-full shrink-0 overflow-hidden bg-surface-container">
        <img
          src={CATEGORY_IMAGES[event.category] ?? CATEGORY_IMAGES.concert}
          alt={`${event.category} event`}
          className="h-full w-full object-cover"
        />
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-surface-container via-surface-container/60 to-transparent"
          aria-hidden="true"
        />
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
          <h3 className="line-clamp-2 font-title text-title-lg text-on-surface-container">{event.name}</h3>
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
          <span className={`font-title text-title-lg tabular-nums ${soldOut ? "text-on-surface-variant" : "text-on-surface-container"}`}>
            {formatPrice(event.price)}
          </span>
          <button
            type="button"
            onClick={() => onBook?.(event)}
            disabled={disabled}
            className={
              disabled
                ? "inline-flex cursor-not-allowed items-center justify-center rounded border border-outline-variant bg-disabled-surface px-4 py-1.5 font-label text-label-lg text-on-disabled-surface"
                : "inline-flex items-center justify-center rounded border border-primary/50 bg-primary/15 px-4 py-1.5 font-label text-label-lg text-primary transition-colors hover:border-primary hover:bg-primary/25 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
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
