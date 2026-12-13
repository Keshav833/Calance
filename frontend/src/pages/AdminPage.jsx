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
    "rounded-md px-3 py-1.5 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500";

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Admin</h1>
          <p className="mt-1 text-sm text-gray-600">Manage events (upcoming events only).</p>
        </div>
        <button
          type="button"
          onClick={() => setEditing({})}
          className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
        >
          Add event
        </button>
      </div>

      {error && (
        <div role="alert" className="mt-4 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
          <button type="button" onClick={load} className="ml-3 font-medium underline">Retry</button>
        </div>
      )}

      {loading ? (
        <div className="mt-6 space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-14 animate-pulse rounded-lg border border-gray-200 bg-white" />
          ))}
        </div>
      ) : events.length === 0 && !error ? (
        <div className="mt-10 rounded-lg border border-dashed border-gray-300 bg-white p-12 text-center text-gray-600">
          No upcoming events.
        </div>
      ) : (
        <>
          {/* One horizontally-scrollable table for all sizes; no separate mobile card layout. */}
          <div className="mt-6 overflow-x-auto rounded-lg border border-gray-200 bg-white shadow-sm">
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-gray-50">
                <tr>
                  {["Code", "Name", "Venue", "Category", "Date", "Price", "Seats", "Actions"].map((h) => (
                    <th key={h} className="px-4 py-3 text-left font-medium text-gray-600">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {events.map((e) => (
                  <tr key={e.id}>
                    <td className="px-4 py-3 font-mono text-xs">{e.code}</td>
                    <td className="px-4 py-3 font-medium">{e.name}</td>
                    <td className="px-4 py-3">{e.venue}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${CATEGORY_STYLES[e.category] ?? "bg-gray-100 text-gray-700"}`}>{e.category}</span>
                    </td>
                    <td className="px-4 py-3">{formatDateTime(e.starts_at)}</td>
                    <td className="px-4 py-3">{formatPrice(e.price)}</td>
                    <td className="px-4 py-3">{e.seats_available}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-2">
                        <button type="button" onClick={() => setEditing(e)} className={`${btn} bg-gray-100 text-gray-700 hover:bg-gray-200`}>Edit</button>
                        <button type="button" onClick={() => setSeatsEvent(e)} className={`${btn} bg-indigo-50 text-indigo-700 hover:bg-indigo-100`}>Add seats</button>
                        <button type="button" onClick={() => setDeleting(e)} className={`${btn} bg-red-50 text-red-700 hover:bg-red-100`}>Delete</button>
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
