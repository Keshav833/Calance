import {
  CATEGORY_STYLES,
  formatDateTime,
  formatPrice,
  hasStarted,
  seatLabel,
} from "../utils/format";

export default function EventCard({ event, onBook }) {
  const soldOut = event.seats_available === 0;
  const started = hasStarted(event.starts_at);
  const disabled = soldOut || started;
  const reason = soldOut ? "Sold out" : started ? "Event already started" : "";

  return (
    <article className="flex flex-col rounded-lg border border-outline-variant bg-surface-container p-5 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-headline text-headline-sm text-on-surface">{event.name}</h3>
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 font-label text-label-sm capitalize ${
            CATEGORY_STYLES[event.category] ?? "bg-surface-elevated text-on-surface-variant"
          }`}
        >
          {event.category}
        </span>
      </div>
      <p className="mt-1 font-body text-body-sm text-on-surface-variant">{event.venue}</p>
      <p className="mt-1 font-body text-body-sm text-on-surface-variant/70">{formatDateTime(event.starts_at)}</p>
      <div className="mt-4 flex items-center justify-between">
        <span className="font-headline text-headline-sm text-on-surface">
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
        <p className="mt-2 text-center font-body text-body-xs text-on-surface-variant/70">{reason}</p>
      )}
    </article>
  );
}
