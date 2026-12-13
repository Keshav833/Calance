import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import ConfirmDialog from "../components/ConfirmDialog";
import Toast from "../components/Toast";
import { cancelBooking, listMyBookings } from "../api/bookings";
import { normalizeApiError } from "../api/errors";
import { formatDateTime, formatPrice } from "../utils/format";

const badge = (status) =>
  status === "confirmed"
    ? "bg-category-conference text-on-category-conference"
    : "bg-status-muted text-on-status-muted";

const DateBlock = ({ iso }) => {
  const d = new Date(iso);
  return (
    <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded border border-outline-variant bg-surface-elevated tabular-nums">
      <span className="font-label text-label-sm uppercase text-primary">
        {d.toLocaleString("en-IN", { month: "short" })}
      </span>
      <span className="font-title text-title-lg text-on-surface">
        {String(d.getDate()).padStart(2, "0")}
      </span>
    </div>
  );
};

const PinIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
    <path d="M12 21s-7-5.1-7-11a7 7 0 1114 0c0 5.9-7 11-7 11z" stroke="currentColor" strokeWidth="1.8" />
    <circle cx="12" cy="10" r="2.5" stroke="currentColor" strokeWidth="1.8" />
  </svg>
);

const TicketIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
    <path d="M4 8a2 2 0 012-2h12a2 2 0 012 2v1a2 2 0 000 4v1a2 2 0 01-2 2H6a2 2 0 01-2-2v-1a2 2 0 000-4V8z" stroke="currentColor" strokeWidth="1.6" />
    <path d="M14 6v2M14 11v2M14 16v2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeDasharray="2 2" />
  </svg>
);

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
      <h1 className="font-headline text-headline-lg text-on-surface">My Bookings</h1>
      <p className="mt-1 font-body text-body-sm text-on-surface-variant">View and manage your ticket bookings.</p>

      {error && (
        <div role="alert" className="mt-4 rounded-md bg-error-surface px-4 py-3 font-body text-body-sm text-on-error-surface">
          {error}
          <button type="button" onClick={load} className="ml-3 font-medium underline">Retry</button>
        </div>
      )}

      {loading ? (
        <div className="mt-6 space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-lg border border-outline-variant bg-surface-container" />
          ))}
        </div>
      ) : bookings.length === 0 && !error ? (
        <div className="mt-10 rounded-lg border border-dashed border-outline-variant bg-surface-container p-12 text-center">
          <p className="font-body text-body-md text-on-surface-variant">You have no bookings yet.</p>
          <Link to="/" className="mt-3 inline-block rounded-md bg-primary px-4 py-2 font-label text-label-lg text-on-primary hover:bg-primary-hover">
            Browse events
          </Link>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {bookings.map((b) => (
            <article key={b.id} className="booking-row grid grid-cols-1 items-start gap-4 rounded-md border border-outline-variant bg-surface-container p-5 transition-colors hover:border-outline md:grid-cols-12 md:items-center md:gap-6 md:p-6">
              <div className="flex items-start gap-4 sm:items-center md:col-span-6 md:gap-6">
                <DateBlock iso={b.event.starts_at} />
                <div className="flex min-w-0 flex-col gap-1">
                  <h2 className="line-clamp-2 font-title text-title-lg text-on-surface">{b.event.name}</h2>
                  <div className="flex items-center gap-1.5 font-body text-body-sm text-on-surface-variant">
                    <PinIcon />
                    <span>{b.event.venue}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 font-body text-body-sm tabular-nums text-on-surface-variant">
                    <span>Booked {formatDateTime(b.booked_at)}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4 md:col-span-3 md:justify-end">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-outline-variant bg-surface-elevated px-3 py-1 font-label text-label-md tabular-nums text-on-surface">
                  <TicketIcon />
                  {b.tickets} ticket{b.tickets === 1 ? "" : "s"}
                </span>
                <span className="font-title text-title-lg tabular-nums text-on-surface">
                  {formatPrice(b.total_price)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-4 border-t border-outline-variant pt-4 md:col-span-3 md:justify-end md:border-t-0 md:pt-0">
                <span role="status" className={`inline-flex items-center rounded-full px-3 py-1 font-label text-label-md capitalize ${badge(b.status)}`}>
                  {b.status}
                </span>
                {b.can_cancel && (
                  <button
                    type="button"
                    onClick={() => { setCancelling(b); setDialogError(""); }}
                    className="inline-flex items-center justify-center rounded border border-outline px-3 py-1.5 font-label text-label-md text-on-surface-variant transition-colors hover:border-on-surface-variant hover:text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    Cancel Booking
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
