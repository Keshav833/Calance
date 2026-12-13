import { useEffect, useRef, useState } from "react";
import { bookEvent } from "../api/events";
import { normalizeApiError } from "../api/errors";
import { formatPrice } from "../utils/format";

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
        className="w-full max-w-md rounded-lg border border-outline-variant bg-surface-container p-6 shadow-xl focus:outline-none"
      >
        <h2 id="booking-title" className="font-headline text-headline-md text-on-surface">
          Book — {event.name}
        </h2>
        <p className="mt-1 font-body text-body-sm text-on-surface-variant">
          {formatPrice(event.price)} per ticket · {event.seats_available} seats left
        </p>

        {error && (
          <div role="alert" className="mt-3 rounded-md bg-error-surface px-3 py-2 font-body text-body-sm text-on-error-surface">
            {error}
          </div>
        )}

        <div className="mt-5 flex items-center gap-3">
          <button
            type="button"
            aria-label="Decrease ticket count"
            onClick={() => setTickets((t) => clamp(t - 1, max))}
            className="h-9 w-9 rounded-md border border-outline-variant font-headline text-title-lg text-on-surface hover:bg-surface-elevated focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            −
          </button>
          <label className="flex-1 font-label text-label-md text-on-surface-variant">
            Tickets
            <input
              type="number"
              min={1}
              max={max}
              value={tickets}
              onChange={onQty}
              className="mt-1 block w-full rounded-md border border-outline-variant bg-surface-elevated px-3 py-2 font-body text-body-sm text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </label>
          <button
            type="button"
            aria-label="Increase ticket count"
            onClick={() => setTickets((t) => clamp(t + 1, max))}
            className="h-9 w-9 rounded-md border border-outline-variant font-headline text-title-lg text-on-surface hover:bg-surface-elevated focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            +
          </button>
        </div>

        <p className="mt-4 text-right font-headline text-headline-md text-on-surface">
          Total: {formatPrice(Number(event.price) * tickets)}
        </p>
        <p className="mt-3 border-t border-outline-variant pt-3 font-body text-body-sm text-on-surface-variant">
          Bookings can be cancelled until the event starts; the seats then return to the event.
        </p>

        <div className="mt-5 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md bg-surface-elevated px-4 py-2 font-label text-label-lg text-on-surface-variant hover:bg-outline focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={confirm}
            disabled={submitting}
            className="rounded-md bg-primary px-4 py-2 font-label text-label-lg text-on-primary hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface-container disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Booking…" : "Confirm booking"}
          </button>
        </div>
      </div>
    </div>
  );
}
