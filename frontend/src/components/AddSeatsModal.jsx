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
        className="w-full max-w-sm rounded-lg bg-white p-6 shadow-xl focus:outline-none"
      >
        <h2 id="add-seats-title" className="text-lg font-bold text-gray-900">
          Add seats — {event.name}
        </h2>
        <p className="mt-1 text-sm text-gray-600">
          Current seats: <span className="font-semibold">{current}</span>
          {added > 0 && (
            <>
              {" "}· New total: <span className="font-semibold">{current + added}</span>
            </>
          )}
        </p>
        <form onSubmit={submit} className="mt-4">
          {error && (
            <div role="alert" className="mb-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>
          )}
          <label htmlFor="seats-to-add" className="block text-sm font-medium text-gray-700">
            Seats to add
            <input
              id="seats-to-add"
              type="number"
              min={1}
              step={1}
              value={seats}
              onChange={(e) => setSeats(e.target.value)}
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </label>
          <div className="mt-5 flex justify-end gap-3">
            <button type="button" onClick={onClose} className="rounded-md bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500">
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Adding…" : "Add seats"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
