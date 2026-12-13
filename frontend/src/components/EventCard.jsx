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
    <article className="flex flex-col rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-lg font-semibold text-gray-900">{event.name}</h3>
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium capitalize ${
            CATEGORY_STYLES[event.category] ?? "bg-gray-100 text-gray-700"
          }`}
        >
          {event.category}
        </span>
      </div>
      <p className="mt-1 text-sm text-gray-600">{event.venue}</p>
      <p className="mt-1 text-sm text-gray-500">{formatDateTime(event.starts_at)}</p>
      <div className="mt-4 flex items-center justify-between">
        <span className="text-lg font-bold text-gray-900">
          {formatPrice(event.price)}
        </span>
        <span className={`text-sm ${soldOut ? "text-red-600" : "text-gray-600"}`}>
          {seatLabel(event.seats_available)}
        </span>
      </div>
      <button
        type="button"
        onClick={() => onBook?.(event)}
        disabled={disabled}
        className="mt-4 w-full rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
      >
        Book tickets
      </button>
      {disabled && (
        <p className="mt-2 text-center text-xs text-gray-500">{reason}</p>
      )}
    </article>
  );
}
