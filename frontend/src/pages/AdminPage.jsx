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
          <h1 className="font-headline text-headline-lg text-on-surface">Event Management</h1>
          <p className="mt-1 font-body text-body-sm text-on-surface-variant">Manage upcoming events.</p>
        </div>
        <button
          type="button"
          onClick={() => setEditing({})}
          className="inline-flex items-center justify-center gap-1 rounded bg-primary px-4 py-2 font-label text-label-lg text-on-primary transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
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
        <div className="mt-10 rounded-md border border-dashed border-outline-variant bg-surface-container p-12 text-center font-body text-body-md text-on-surface-variant">
          No upcoming events.
        </div>
      ) : (
        <>
          <section aria-label="Inventory summary" className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-5">
            {[
              { label: "Total Events (upcoming)", value: events.length, icon: "event" },
              { label: "Total Seats Available", value: events.reduce((s, e) => s + e.seats_available, 0).toLocaleString("en-IN"), icon: "seat" },
              { label: "Sold Out Events", value: events.filter((e) => e.seats_available === 0).length, warm: true },
            ].map((k) => (
              <div key={k.label} className="neu flex flex-col gap-2 rounded-md border border-outline-variant bg-surface-container p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-label-md text-on-surface-variant">{k.label}</span>
                  {k.warm ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-status-warm px-2 py-0.5 font-label text-label-sm text-on-status-warm">
                      <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
                      At capacity
                    </span>
                  ) : (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="text-on-surface-variant">
                      {k.icon === "seat" ? (
                        <path d="M5 11V7a2 2 0 012-2h10a2 2 0 012 2v4M5 11h14a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1v-4a1 1 0 011-1zM7 16h.01M17 16h.01" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                      ) : (
                        <path d="M8 2v3M16 2v3M3 9h18M5 5h14a1 1 0 011 1v12a1 1 0 01-1 1H5a1 1 0 01-1-1V6a1 1 0 011-1zM12 12v4M10 14h4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                      )}
                    </svg>
                  )}
                </div>
                <span className={`font-display text-display-lg-mobile tabular-nums md:text-display-lg ${k.warm ? "text-on-status-warm" : "text-on-surface"}`}>
                  {k.value}
                </span>
              </div>
            ))}
          </section>

          {/* One horizontally-scrollable table for all sizes; no separate mobile card layout. */}
          <div className="neu mt-6 overflow-hidden rounded-md border border-outline-variant bg-surface-container">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-outline-variant bg-surface-elevated">
                    {["Code", "Event Name & Venue", "Category", "Date & Time", "Price", "Seats Left", "Actions"].map((h, i) => (
                      <th key={h} scope="col" className={`px-4 py-3 font-label text-label-md whitespace-nowrap text-on-surface-variant ${i >= 4 ? "text-right" : ""}`}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {events.map((e) => (
                    <tr key={e.id} className="transition-colors hover:bg-surface-elevated">
                      <td className="px-5 py-4 whitespace-nowrap">
                        <span className="inline-flex items-center rounded border border-outline-variant bg-surface-elevated px-2 py-0.5 font-mono text-mono-sm tabular-nums text-on-surface-variant">{e.code}</span>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex flex-col gap-1">
                          <span className="font-title text-title-md text-on-surface">{e.name}</span>
                          <span className="font-body text-body-sm text-on-surface-variant">{e.venue}</span>
                        </div>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center rounded-full px-3 py-1 font-label text-label-md capitalize ${CATEGORY_STYLES[e.category] ?? "bg-surface-elevated text-on-surface-variant"}`}>{e.category}</span>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <span className="font-body text-body-sm tabular-nums text-on-surface-variant">{formatDateTime(e.starts_at)}</span>
                      </td>
                      <td className="px-4 py-4 text-right whitespace-nowrap">
                        <span className="font-title text-title-md tabular-nums text-on-surface">{formatPrice(e.price)}</span>
                      </td>
                      <td className="px-4 py-4 text-right whitespace-nowrap">
                        <span className={`inline-flex items-center rounded-full px-3 py-1 font-label text-label-md tabular-nums ${e.seats_available === 0 ? "bg-status-muted text-on-status-muted" : e.seats_available <= 12 ? "bg-status-warm text-on-status-warm" : "bg-status-neutral text-on-status-neutral"}`}>
                          {e.seats_available}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-2">
                          <button type="button" onClick={() => setSeatsEvent(e)} className="neu-sm inline-flex items-center gap-1 rounded border border-outline-variant bg-surface-elevated px-2 py-1 font-label text-label-md text-on-surface transition-colors hover:border-outline">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
                            Add seats
                          </button>
                          <button type="button" onClick={() => setEditing(e)} className="rounded border border-outline-variant px-2 py-1 font-label text-label-md text-on-surface-variant transition-colors hover:border-outline hover:text-on-surface">
                            Edit
                          </button>
                          <button type="button" onClick={() => setDeleting(e)} aria-label={`Delete ${e.name}`} className="rounded p-1 text-on-error-surface transition-colors hover:bg-error-surface">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 7h16M9 7V5a1 1 0 011-1h4a1 1 0 011 1v2m-9 0l1 13h8l1-13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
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
