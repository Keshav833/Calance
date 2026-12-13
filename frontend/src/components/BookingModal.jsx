import { useEffect, useRef, useState } from "react";
import { bookEvent } from "../api/events";
import { normalizeApiError } from "../api/errors";
import { formatPrice, seatLabel } from "../utils/format";

const clamp = (n, max) => Math.min(max, Math.max(1, Math.floor(n) || 1));

export default function BookingModal({ event, onClose, onBooked }) {
  const max = event.seats_available;
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const dialogRef = useRef(null);
  const prevFocus = useRef(null);

  useEffect(() => {
    prevFocus.current = document.activeElement;
    dialogRef.current?.focus();
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      prevFocus.current?.focus?.();
    };
  }, [onClose]);

  const onQty = (e) => setTickets(clamp(Number(e.target.value), max));

  const confirm = async () => {
    setSubmitting(true);
    setError("");
    try {
      const booking = await bookEvent(event.id, tickets);
      onBooked(booking);
      onClose();
    } catch (err) {
      const { message, fieldErrors } = normalizeApiError(err);
      setError(fieldErrors.tickets?.[0] ?? message);
    } finally {
      setSubmitting(false);
    }
  };

  const onDialogKey = (e) => {
    if (e.key !== "Tab") return;
    const focusables = dialogRef.current.querySelectorAll(
      "button, input, [tabindex]:not([tabindex='-1'])"
    );
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const unit = Number(event.price);
  const soldOut = max === 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-title"
        ref={dialogRef}
        tabIndex={-1}
        onKeyDown={onDialogKey}
        onClick={(e) => e.stopPropagation()}
        className="neu-lg w-full max-w-md rounded-md border border-outline-variant bg-surface-container p-6 shadow-xl focus:outline-none"
      >
        <h2 id="booking-title" className="font-headline text-headline-md text-on-surface">
          Book — {event.name}
        </h2>

        {error && (
          <div role="alert" className="mt-3 rounded border border-on-error-surface bg-error-surface px-3 py-2 font-body text-body-sm text-on-error-surface">
            {error}
          </div>
        )}

        <div className="mt-5 flex items-baseline justify-between gap-2 border-b border-outline-variant pb-4">
          <div className="flex items-baseline gap-1.5">
            <span className="font-headline text-headline-lg tabular-nums text-on-surface">
              {formatPrice(event.price)}
            </span>
            <span className="font-body text-body-sm text-on-surface-variant">/ ticket</span>
          </div>
          <span className={`inline-flex items-center rounded-full px-3 py-1 font-label text-label-md tabular-nums ${soldOut ? "bg-status-muted text-on-status-muted" : "bg-status-warm text-on-status-warm"}`}>
            {seatLabel(max)}
          </span>
        </div>

        <div className="mt-5 flex items-center justify-between gap-4">
          <label htmlFor="booking-tickets" className="font-label text-label-lg text-on-surface">
            Tickets
          </label>
          <div className="inline-flex items-center rounded border border-transparent bg-surface neu-inset">
            <button
              type="button"
              aria-label="Decrease ticket count"
              onClick={() => setTickets((t) => clamp(t - 1, max))}
              disabled={tickets <= 1}
              className="inline-flex h-9 w-9 items-center justify-center text-on-surface-variant transition-colors hover:text-on-surface disabled:cursor-not-allowed disabled:opacity-40"
            >
              −
            </button>
            <input
              id="booking-tickets"
              type="number"
              min={1}
              max={max}
              value={tickets}
              onChange={onQty}
              aria-live="polite"
              className="w-12 border-0 bg-transparent p-0 text-center font-title text-title-md tabular-nums text-on-surface focus:outline-none"
            />
            <button
              type="button"
              aria-label="Increase ticket count"
              onClick={() => setTickets((t) => clamp(t + 1, max))}
              disabled={tickets >= max}
              className="inline-flex h-9 w-9 items-center justify-center text-on-surface-variant transition-colors hover:text-on-surface disabled:cursor-not-allowed disabled:opacity-40"
            >
              +
            </button>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2 border-t border-outline-variant pt-4">
          <div className="flex items-center justify-between gap-4 font-body text-body-sm text-on-surface-variant">
            <span>Price</span>
            <span className="tabular-nums text-on-surface">{formatPrice(unit)}</span>
          </div>
          <div className="mt-1 flex items-center justify-between gap-4 border-t border-outline-variant pt-3">
            <span className="font-title text-title-md text-on-surface">Total</span>
            <span className="font-headline text-headline-md tabular-nums text-on-surface">
              {formatPrice(unit * tickets)}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={confirm}
          disabled={submitting || soldOut}
          className="neu-btn mt-5 inline-flex w-full items-center justify-center rounded border border-primary-outline bg-primary-subtle px-4 py-3 font-label text-label-lg text-primary transition-colors hover:border-primary hover:bg-primary-subtle-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? "Booking…" : "Confirm booking"}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="mt-3 w-full text-center font-label text-label-md text-on-surface-variant transition-colors hover:text-on-surface"
        >
          Cancel
        </button>
        <p className="mt-3 font-body text-body-sm text-on-surface-variant">
          Bookings can be cancelled until the event starts; the seats then return to the event.
        </p>
      </div>
    </div>
  );
}
