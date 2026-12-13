import { useCallback, useEffect, useState } from "react";
import { deleteEvent, listEvents } from "../api/events";
import { normalizeApiError } from "../api/errors";
import { CATEGORY_STYLES, formatDateTime, formatPrice } from "../utils/format";
import EventForm from "../components/EventForm";
import ConfirmDialog from "../components/ConfirmDialog";
import AddSeatsModal from "../components/AddSeatsModal";
import Toast from "../components/Toast";

export default function AdminPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(null); // null = closed, {} = create, event = edit
  const [deleting, setDeleting] = useState(null);
  const [seatsEvent, setSeatsEvent] = useState(null);
  const [toast, setToast] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    setError("");
    // GET /events returns upcoming events only, so this table shows upcoming events.
    listEvents()
      .then(setEvents)
      .catch((err) => setError(normalizeApiError(err).message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(load, [load]);

  const confirmDelete = async () => {
    try {
      await deleteEvent(deleting.id);
      setDeleting(null);
      setToast({ type: "success", message: `Deleted ${deleting.name}.` });
      load();
    } catch (err) {
      setToast({ type: "error", message: normalizeApiError(err).message });
      setDeleting(null);
    }
  };

  const btn =
    "rounded-md px-3 py-1.5 font-label text-label-md focus:outline-none focus-visible:ring-2 focus-visible:ring-primary";

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-headline text-headline-md text-on-surface">Admin</h1>
          <p className="mt-1 font-body text-body-sm text-on-surface-variant">Manage events (upcoming events only).</p>
        </div>
        <button
          type="button"
          onClick={() => setEditing({})}
          className="rounded-md bg-primary px-4 py-2 font-label text-label-lg text-on-primary hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface-container"
        >
          Add event
        </button>
      </div>

      {error && (
        <div role="alert" className="mt-4 rounded-md bg-error-surface px-4 py-3 font-body text-body-sm text-on-error-surface">
          {error}
          <button type="button" onClick={load} className="ml-3 font-medium underline">Retry</button>
        </div>
      )}

      {loading ? (
        <div className="mt-6 space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-14 animate-pulse rounded-lg border border-outline-variant bg-surface-container" />
          ))}
        </div>
      ) : events.length === 0 && !error ? (
        <div className="mt-10 rounded-lg border border-dashed border-outline-variant bg-surface-container p-12 text-center font-body text-body-md text-on-surface-variant">
          No upcoming events.
        </div>
      ) : (
        <>
          {/* One horizontally-scrollable table for all sizes; no separate mobile card layout. */}
          <div className="mt-6 overflow-x-auto rounded-lg border border-outline-variant bg-surface-container shadow-sm">
            <table className="min-w-full divide-y divide-outline-variant font-body text-body-sm">
              <thead className="bg-surface-elevated">
                <tr>
                  {["Code", "Name", "Venue", "Category", "Date", "Price", "Seats", "Actions"].map((h) => (
                    <th key={h} className="px-4 py-3 text-left font-label text-label-sm text-on-surface-variant">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {events.map((e) => (
                  <tr key={e.id}>
                    <td className="px-4 py-3 font-mono text-mono-sm text-on-surface-variant">{e.code}</td>
                    <td className="px-4 py-3 font-semibold text-on-surface">{e.name}</td>
                    <td className="px-4 py-3 text-on-surface-variant">{e.venue}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 font-label text-label-sm capitalize ${CATEGORY_STYLES[e.category] ?? "bg-surface-elevated text-on-surface-variant"}`}>{e.category}</span>
                    </td>
                    <td className="px-4 py-3 text-on-surface-variant">{formatDateTime(e.starts_at)}</td>
                    <td className="px-4 py-3 text-on-surface">{formatPrice(e.price)}</td>
                    <td className="px-4 py-3 text-on-surface">{e.seats_available}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-2">
                        <button type="button" onClick={() => setEditing(e)} className={`${btn} bg-surface-elevated text-on-surface-variant hover:bg-outline`}>Edit</button>
                        <button type="button" onClick={() => setSeatsEvent(e)} className={`${btn} border border-primary text-primary hover:bg-surface-elevated`}>Add seats</button>
                        <button type="button" onClick={() => setDeleting(e)} className={`${btn} border border-on-error-surface text-on-error-surface hover:bg-error-surface`}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

        </>
      )}

      {editing !== null && (
        <EventForm
          event={editing.id ? editing : null}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setToast({ type: "success", message: editing.id ? "Event updated." : "Event created." });
            load();
          }}
        />
      )}

      {deleting && (
        <ConfirmDialog
          title={`Delete ${deleting.name}?`}
          message="This will permanently delete the event. All bookings for this event will be deleted too."
          danger
          onConfirm={confirmDelete}
          onClose={() => setDeleting(null)}
        />
      )}

      {seatsEvent && (
        <AddSeatsModal
          event={seatsEvent}
          onClose={() => setSeatsEvent(null)}
          onDone={() => {
            setToast({ type: "success", message: "Seats added." });
            load();
          }}
        />
      )}
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
