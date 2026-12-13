import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { bookEvent, listEvents } from "../api/events";
import { normalizeApiError } from "../api/errors";
import { CATEGORY_IMAGES } from "../components/EventCard";
import {
  CATEGORY_STYLES,
  formatDateTime,
  formatPrice,
  hasStarted,
  seatLabel,
} from "../utils/format";

const clamp = (n, max) => Math.min(max, Math.max(1, Math.floor(n) || 1));

const ArrowBackIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
    <path d="M19 12H5m7-7l-7 7 7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const CalIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <rect x="3" y="5" width="18" height="16" rx="2" stroke="currentColor" strokeWidth="1.8" />
    <path d="M8 3v4M16 3v4M3 10h18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const PinIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M12 21s-7-5.1-7-11a7 7 0 1114 0c0 5.9-7 11-7 11z" stroke="currentColor" strokeWidth="1.8" />
    <circle cx="12" cy="10" r="2.5" stroke="currentColor" strokeWidth="1.8" />
  </svg>
);

const SeatIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M5 11V8a3 3 0 016 0v3M8 11v6M8 17v3M13 11V8a3 3 0 016 0v3M16 11v6M16 17v3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const metaIconWrap =
  "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded border border-outline-variant bg-surface-elevated text-on-surface-variant";

export default function EventDetailPage() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [booking, setBooking] = useState(null);

  useEffect(() => {
    let cancelled = false;
    listEvents()
      .then((events) => {
        if (cancelled) return;
        const found = events.find((e) => String(e.id) === String(id));
        if (found) setEvent(found);
        else setNotFound(true);
      })
      .catch(() => {
        if (!cancelled) setError("Could not load this event. Please try again.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 md:px-8">
        <div className="h-64 animate-pulse rounded-md border border-outline-variant bg-surface-container" />
      </div>
    );
  }

  if (notFound || (!event && !error)) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 md:px-8">
        <p className="font-body text-body-md text-on-surface-variant">Event not found.</p>
        <Link to="/" className="mt-2 inline-flex items-center gap-1 font-label text-label-lg text-primary hover:text-primary-hover">
          <ArrowBackIcon /> Back to Events
        </Link>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 md:px-8">
        <div role="alert" className="rounded-md bg-error-surface px-4 py-3 font-body text-body-sm text-on-error-surface">
          {error}
        </div>
      </div>
    );
  }

  const max = event.seats_available;
  const unit = Number(event.price);
  const total = unit * tickets;
  const soldOut = max === 0;
  const started = hasStarted(event.starts_at);
  const disabled = soldOut || started;
  const catStyle = CATEGORY_STYLES[event.category] ?? "";

  const confirm = async () => {
    setSubmitting(true);
    setError("");
    try {
      const result = await bookEvent(event.id, tickets);
      setBooking(result);
      setEvent((e) => ({ ...e, seats_available: e.seats_available - result.tickets }));
    } catch (err) {
      const { message, fieldErrors } = normalizeApiError(err);
      setError(fieldErrors.tickets?.[0] ?? message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-8 md:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/"
          className="inline-flex items-center gap-1 font-label text-label-lg text-on-surface-variant transition-colors hover:text-on-surface"
        >
          <ArrowBackIcon /> Back to Events
        </Link>
      </div>

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <div className="flex flex-col gap-6 lg:col-span-8">
          <section
            aria-labelledby="event-title"
            className="overflow-hidden rounded-md border border-outline-variant bg-surface-container"
          >
            <div className="relative h-52 w-full shrink-0 overflow-hidden bg-surface-container">
              <img
                src={CATEGORY_IMAGES[event.category] ?? CATEGORY_IMAGES.concert}
                alt={`${event.category} event`}
                className="h-full w-full object-cover"
              />
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-surface-container via-surface-container/70 to-transparent"
                aria-hidden="true"
              />
            </div>

            <div className="relative z-10 -mt-4 flex flex-col gap-6 px-6 pb-6 pt-2 md:px-8 md:pb-8">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center rounded-full px-3 py-1 font-label text-label-md capitalize ${catStyle}`}
                >
                  {event.category}
                </span>
                <span className="inline-flex items-center rounded border border-outline-variant bg-surface-elevated px-2 py-1 font-mono text-mono-sm text-on-surface-variant">
                  {event.code}
                </span>
              </div>

              <h1
                id="event-title"
                className="text-balance font-display text-display-lg-mobile font-bold text-on-surface md:text-display-lg"
              >
                {event.name}
              </h1>

              <div className="grid grid-cols-1 gap-6 border-t border-outline-variant pt-6 sm:grid-cols-3">
                <div className="flex items-start gap-3">
                  <span className={metaIconWrap}>
                    <CalIcon />
                  </span>
                  <div className="flex flex-col gap-1">
                    <span className="font-label text-label-md text-on-surface-variant">Date &amp; Time</span>
                    <span className="font-body text-body-sm tabular-nums text-on-surface">{formatDateTime(event.starts_at)}</span>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <span className={metaIconWrap}>
                    <PinIcon />
                  </span>
                  <div className="flex flex-col gap-1">
                    <span className="font-label text-label-md text-on-surface-variant">Venue</span>
                    <span className="font-body text-body-sm text-on-surface">{event.venue}</span>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <span className={metaIconWrap}>
                    <SeatIcon />
                  </span>
                  <div className="flex flex-col gap-1">
                    <span className="font-label text-label-md text-on-surface-variant">Remaining Capacity</span>
                    <span className={`font-body text-body-sm tabular-nums ${soldOut ? "text-on-surface-variant" : "text-on-status-warm"}`}>
                      {seatLabel(max)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-md border border-outline-variant bg-surface-container p-6">
            <h2 className="font-headline text-headline-md text-on-surface">Tickets</h2>
            <p className="mt-2 font-body text-body-md text-on-surface-variant">
              {formatPrice(unit)} per ticket. Bookings can be cancelled until the event starts; the seats then return to the event.
            </p>
          </section>
        </div>

        <aside className="lg:col-span-4 lg:sticky lg:top-24" aria-label="Ticket booking">
          {!booking ? (
            <div className="neu-lg flex flex-col gap-6 rounded-md border border-outline-variant/60 bg-surface-container p-6">
              <div className="flex items-baseline justify-between gap-2 border-b border-outline-variant pb-4">
                <div className="flex items-baseline gap-1">
                  <span className="font-headline text-headline-lg tabular-nums text-on-surface">{formatPrice(unit)}</span>
                  <span className="font-body text-body-sm text-on-surface-variant">/ ticket</span>
                </div>
                <span
                  role="status"
                  className={`inline-flex items-center rounded-full px-3 py-1 font-label text-label-md tabular-nums ${
                    soldOut
                      ? "bg-status-muted text-on-status-muted"
                      : max <= 12
                        ? "bg-status-warm text-on-status-warm"
                        : "bg-status-neutral text-on-status-neutral"
                  }`}
                >
                  {max} left
                </span>
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-4">
                  <label htmlFor="ticket-qty" className="font-label text-label-lg text-on-surface">
                    Tickets
                  </label>
                  <div className="neu-inset inline-flex items-center rounded border border-transparent bg-surface">
                    <button
                      type="button"
                      aria-label="Decrease ticket quantity"
                      disabled={tickets <= 1}
                      onClick={() => setTickets((t) => clamp(t - 1, max))}
                      className="inline-flex h-9 w-9 items-center justify-center text-on-surface-variant transition-colors hover:text-on-surface disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      −
                    </button>
                    <input
                      id="ticket-qty"
                      type="text"
                      readOnly
                      aria-live="polite"
                      value={tickets}
                      className="w-10 border-0 bg-transparent p-0 text-center font-title text-title-md tabular-nums text-on-surface focus:outline-none"
                    />
                    <button
                      type="button"
                      aria-label="Increase ticket quantity"
                      disabled={tickets >= max}
                      onClick={() => setTickets((t) => clamp(t + 1, max))}
                      className="inline-flex h-9 w-9 items-center justify-center text-on-surface-variant transition-colors hover:text-on-surface disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      +
                    </button>
                  </div>
                </div>
                {error && (
                  <p role="alert" className="min-h-5 font-body text-body-sm text-on-error-surface">
                    {error}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-2 border-t border-outline-variant pt-4">
                <div className="flex items-center justify-between gap-4 font-body text-body-sm text-on-surface-variant">
                  <span>Price × {tickets}</span>
                  <span className="tabular-nums text-on-surface">{formatPrice(total)}</span>
                </div>
                <div className="flex items-center justify-between gap-4 pt-2 mt-1 border-t border-outline-variant">
                  <span className="font-title text-title-md text-on-surface">Total</span>
                  <span className="font-headline text-headline-md tabular-nums text-on-surface">{formatPrice(total)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={confirm}
                disabled={disabled || submitting}
                className={
                  disabled || submitting
                    ? "inline-flex w-full cursor-not-allowed items-center justify-center rounded border border-outline-variant bg-disabled-surface px-6 py-3 font-label text-label-lg text-on-disabled-surface"
                    : "neu-btn inline-flex w-full items-center justify-center rounded border border-primary/50 bg-primary/15 px-6 py-3 font-label text-label-lg text-primary transition-colors hover:border-primary hover:bg-primary/25 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                }
              >
                {submitting ? "Booking…" : "Confirm Booking"}
              </button>
              {disabled && (
                <p className="text-center font-body text-label-sm text-on-surface-variant">
                  {soldOut ? "Sold out" : "Event already started"}
                </p>
              )}
            </div>
          ) : (
            <div className="neu-lg flex flex-col gap-6 rounded-md border border-outline-variant/60 bg-surface-container p-6">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-status-neutral px-3 py-1 font-label text-label-md text-on-status-neutral">
                  Confirmed
                </span>
                <span className="font-mono text-mono-sm text-on-surface-variant">#{booking.id}</span>
              </div>
              <div className="flex flex-col gap-1">
                <h2 className="font-headline text-headline-md text-on-surface">Booking Confirmed</h2>
                <p className="font-body text-body-sm text-on-surface-variant">
                  Your tickets for {event.name} have been booked.
                </p>
              </div>
              <div className="neu-inset flex flex-col gap-2 rounded border border-transparent bg-surface p-4">
                <div className="flex items-center justify-between gap-4 font-body text-body-sm text-on-surface-variant">
                  <span>Booking ID</span>
                  <span className="font-mono text-mono-sm text-on-surface">#{booking.id}</span>
                </div>
                <div className="flex items-center justify-between gap-4 font-body text-body-sm text-on-surface-variant">
                  <span>Tickets reserved</span>
                  <span className="tabular-nums text-on-surface">{booking.tickets}</span>
                </div>
                <div className="mt-1 flex items-center justify-between gap-4 border-t border-outline-variant pt-2">
                  <span className="font-title text-title-md text-on-surface">Total Paid</span>
                  <span className="font-headline text-headline-md tabular-nums text-on-surface">
                    {formatPrice(booking.total_price ?? total)}
                  </span>
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <Link
                  to="/bookings"
                  className="inline-flex w-full items-center justify-center rounded border border-primary/50 bg-primary/15 px-6 py-3 font-label text-label-lg text-primary transition-colors hover:border-primary hover:bg-primary/25"
                >
                  View in My Bookings
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setBooking(null);
                    setTickets(1);
                    setError("");
                  }}
                  className="w-full rounded px-4 py-1 font-label text-label-md text-on-surface-variant transition-colors hover:text-on-surface"
                >
                  Book another ticket
                </button>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
