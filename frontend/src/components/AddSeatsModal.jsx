import { useEffect, useRef, useState } from "react";
import { addSeats } from "../api/events";
import { normalizeApiError } from "../api/errors";

export default function AddSeatsModal({ event, onClose, onDone }) {
  const [seats, setSeats] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const dialogRef = useRef(null);
  const prevFocus = useRef(null);
  const current = event.seats_available;
  const added = /^\d+$/.test(seats) ? Number(seats) : 0;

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

  const submit = async (e) => {
    e.preventDefault();
    if (added < 1) {
      setError("Enter a whole number of seats (1 or more).");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const updated = await addSeats(event.id, added);
      onDone(updated);
      onClose();
    } catch (err) {
      const { message, fieldErrors } = normalizeApiError(err);
      setError(fieldErrors.seats?.[0] ?? message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-seats-title"
        ref={dialogRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="neu-lg w-full max-w-sm rounded-md border border-outline-variant bg-surface-container p-6 shadow-xl focus:outline-none"
      >
        <h2 id="add-seats-title" className="font-headline text-headline-lg text-on-surface">
          Add seats — {event.name}
        </h2>
        <p className="mt-1 font-body text-body-sm text-on-surface-variant">
          Current seats: <span className="font-semibold">{current}</span>
          {added > 0 && (
            <>
              {" "}· New total: <span className="font-semibold">{current + added}</span>
            </>
          )}
        </p>
        <form onSubmit={submit} className="mt-4">
          {error && (
            <div role="alert" className="mb-3 rounded border border-on-error-surface bg-error-surface px-3 py-2 font-body text-body-sm text-on-error-surface">{error}</div>
          )}
          <label htmlFor="seats-to-add" className="font-label text-label-lg text-on-surface">
            Seats to add
            <input
              id="seats-to-add"
              type="number"
              min={1}
              step={1}
              value={seats}
              onChange={(e) => setSeats(e.target.value)}
              className="mt-1 block w-full rounded border border-transparent bg-surface px-4 py-2 font-body text-body-md text-on-surface neu-inset transition-colors focus:border-primary focus:outline-none"
            />
          </label>
          <div className="mt-5 flex justify-end gap-3">
            <button type="button" onClick={onClose} className="rounded border border-outline-variant px-4 py-2 font-label text-label-lg text-on-surface-variant transition-colors hover:border-outline hover:text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="neu-btn rounded bg-primary px-4 py-2 font-label text-label-lg text-on-primary transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface-container disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Adding…" : "Add seats"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
