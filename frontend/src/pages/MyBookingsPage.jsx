import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import ConfirmDialog from "../components/ConfirmDialog";
import Toast from "../components/Toast";
import { cancelBooking, listMyBookings } from "../api/bookings";
import { normalizeApiError } from "../api/errors";
import { formatDateTime, formatPrice } from "../utils/format";

const badge = (status) =>
  status === "confirmed"
    ? "bg-green-100 text-green-700"
    : "bg-gray-200 text-gray-600";

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelling, setCancelling] = useState(null);
  const [dialogError, setDialogError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    setError("");
    listMyBookings()
      .then(setBookings)
      .catch((err) => setError(normalizeApiError(err).message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(load, [load]);

  const confirmCancel = async () => {
    setSubmitting(true);
    setDialogError("");
    try {
      const updated = await cancelBooking(cancelling.id);
      setBookings((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
      setCancelling(null);
      setToast({ type: "success", message: "Booking cancelled." });
    } catch (err) {
      setDialogError(normalizeApiError(err).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900">My Bookings</h1>
      <p className="mt-1 text-sm text-gray-600">View and manage your ticket bookings.</p>

      {error && (
        <div role="alert" className="mt-4 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
          <button type="button" onClick={load} className="ml-3 font-medium underline">Retry</button>
        </div>
      )}

      {loading ? (
        <div className="mt-6 space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-lg border border-gray-200 bg-white" />
          ))}
        </div>
      ) : bookings.length === 0 && !error ? (
        <div className="mt-10 rounded-lg border border-dashed border-gray-300 bg-white p-12 text-center">
          <p className="text-gray-600">You have no bookings yet.</p>
          <Link to="/" className="mt-3 inline-block rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
            Browse events
          </Link>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {bookings.map((b) => (
            <article key={b.id} className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">{b.event.name}</h2>
                  <p className="text-sm text-gray-600">{b.event.venue}</p>
                  <p className="mt-1 text-sm text-gray-500">{formatDateTime(b.event.starts_at)}</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${badge(b.status)}`}>
                  {b.status}
                </span>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">
                <div className="text-sm text-gray-600">
                  <span className="font-medium">{b.tickets}</span> ticket(s) · Total{" "}
                  <span className="font-bold text-gray-900">{formatPrice(b.total_price)}</span>
                  <span className="ml-2 text-gray-400">Booked {formatDateTime(b.booked_at)}</span>
                </div>
                {b.can_cancel && (
                  <button
                    type="button"
                    onClick={() => { setCancelling(b); setDialogError(""); }}
                    className="rounded-md border border-red-300 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {cancelling && (
        <ConfirmDialog
          title="Cancel booking?"
          message={`Cancel your booking for ${cancelling.event.name}? The tickets will be released.`}
          danger
          submitting={submitting}
          error={dialogError}
          onConfirm={confirmCancel}
          onClose={() => setCancelling(null)}
        />
      )}
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
