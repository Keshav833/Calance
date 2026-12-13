import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import EventCard from "../components/EventCard";
import BookingModal from "../components/BookingModal";
import Toast from "../components/Toast";
import { listEvents, searchEvents } from "../api/events";
import { normalizeApiError } from "../api/errors";

const PARAM_KEYS = [
  "name", "venue", "category", "date_from", "date_to", "min_price", "max_price",
];
const CATEGORIES = ["concert", "conference", "sports", "theatre"];
const inputClass =
  "w-full rounded-md border border-outline-variant bg-surface-elevated px-3 py-2 font-body text-body-sm text-on-surface shadow-sm placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary";
const labelClass = "block font-label text-label-sm text-on-surface-variant";

const filtersFromParams = (params) =>
  Object.fromEntries(PARAM_KEYS.map((k) => [k, params.get(k) ?? ""]));
const hasFilters = (f) => PARAM_KEYS.some((k) => f[k] !== "");
const rangesValid = (f) =>
  !(f.date_from && f.date_to && f.date_from > f.date_to) &&
  !(f.min_price !== "" && f.max_price !== "" && Number(f.min_price) > Number(f.max_price));

export default function EventsPage() {
  const [params, setParams] = useSearchParams();
  const filters = useMemo(() => filtersFromParams(params), [params]);
  const [draft, setDraft] = useState(filters);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [rangeError, setRangeError] = useState("");
  const reqId = useRef(0);
  const debounce = useRef();
  const [bookingEvent, setBookingEvent] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => setDraft(filters), [filters]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next);
  };

  const onText = (key) => (e) => {
    const v = e.target.value;
    setDraft((d) => ({ ...d, [key]: v }));
    clearTimeout(debounce.current);
    debounce.current = setTimeout(() => updateParam(key, v), 300);
  };
  const onSelect = (key) => (e) => updateParam(key, e.target.value);
  const clear = () => {
    clearTimeout(debounce.current);
    setDraft(Object.fromEntries(PARAM_KEYS.map((k) => [k, ""])));
    setParams(new URLSearchParams());
  };

  useEffect(() => {
    if (!rangesValid(filters)) {
      setRangeError("Check that the date and price ranges are valid.");
      setLoading(false);
      return;
    }
    setRangeError("");
    const id = ++reqId.current;
    setLoading(true);
    setError("");
    const req = hasFilters(filters) ? searchEvents(filters) : listEvents();
    req
      .then((data) => {
        if (id === reqId.current) setEvents(data);
      })
      .catch((err) => {
        if (id === reqId.current) setError(normalizeApiError(err).message);
      })
      .finally(() => {
        if (id === reqId.current) setLoading(false);
      });
  }, [filters]);

  const field = (key, label, props = {}) => (
    <label className={labelClass}>
      {label}
      <input
        {...props}
        value={draft[key]}
        onChange={onText(key)}
        className={`${inputClass} mt-1`}
      />
    </label>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">Upcoming Events</h1>
          {!loading && !error && !rangeError && (
            <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
              {events.length} event{events.length === 1 ? "" : "s"}
            </span>
          )}
          <p className="mt-1 font-body text-body-sm text-on-surface-variant">Browse upcoming events and book tickets.</p>
        </div>
        {hasFilters(filters) && (
          <button type="button" onClick={clear} className="font-label text-label-md text-primary hover:text-primary-hover">
            Clear filters
          </button>
        )}
      </div>

      <div className="mt-6 flex flex-wrap items-end gap-3 rounded-md border border-outline-variant bg-surface-container p-4 shadow-sm">
        {field("name", "Name")}
        {field("venue", "Venue")}
        <label className={labelClass}>
          Category
          <select value={draft.category} onChange={onSelect("category")} className={`${inputClass} mt-1`}>
            <option value="">All</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </label>
        {field("date_from", "From", { type: "date" })}
        {field("date_to", "To", { type: "date" })}
        {field("min_price", "Min ₹", { type: "number", min: "0", step: "0.01" })}
        {field("max_price", "Max ₹", { type: "number", min: "0", step: "0.01" })}
      </div>

      {(rangeError || error) && (
        <div role="alert" className="mt-4 rounded-md bg-error-surface px-4 py-3 font-body text-body-sm text-error">
          {rangeError || error}
          {error && (
            <button type="button" onClick={() => window.location.reload()} className="ml-3 font-medium underline">
              Retry
            </button>
          )}
        </div>
      )}

      {loading ? (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-44 animate-pulse rounded-lg border border-outline-variant bg-surface-container" />
          ))}
        </div>
      ) : events.length === 0 && !error && !rangeError ? (
        <div className="mt-10 rounded-lg border border-dashed border-outline-variant bg-surface-container p-12 text-center">
          <p className="font-body text-body-md text-on-surface-variant">No events match your filters.</p>
          <button type="button" onClick={clear} className="mt-3 rounded-md bg-primary px-4 py-2 font-label text-label-lg text-on-primary hover:bg-primary-hover">
            Clear filters
          </button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard key={event.id} event={event} onBook={setBookingEvent} />
          ))}
        </div>
      )}

      {bookingEvent && (
        <BookingModal
          event={bookingEvent}
          onClose={() => setBookingEvent(null)}
          onBooked={(booking) => {
            setEvents((prev) =>
              prev.map((e) =>
                e.id === bookingEvent.id
                  ? { ...e, seats_available: e.seats_available - booking.tickets }
                  : e
              )
            );
            setToast({
              type: "success",
              message: `Booked ${booking.tickets} ticket(s) for ${bookingEvent.name}.`,
            });
          }}
        />
      )}
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
