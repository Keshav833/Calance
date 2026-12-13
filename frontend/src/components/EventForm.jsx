import { useEffect, useRef, useState } from "react";
import { createEvent, updateEvent } from "../api/events";
import { normalizeApiError } from "../api/errors";

const CATEGORIES = ["concert", "conference", "sports", "theatre"];
const inputClass =
  "mt-1 block w-full rounded border border-transparent bg-surface px-4 py-2 font-body text-body-md text-on-surface neu-inset transition-colors focus:border-primary focus:outline-none";

const toLocalInput = (iso) => {
  const d = new Date(iso);
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

function Field({ name, label, type = "text", value, onChange, error, options }) {
  return (
    <div>
      <label htmlFor={name} className="font-label text-label-lg text-on-surface">
        {label}
      </label>
      {type === "select" ? (
        <select id={name} name={name} value={value} onChange={onChange} className={inputClass}>
          {options.map((o) => (
            <option key={o} value={o}>{o}</option>
          ))}
        </select>
      ) : (
        <input id={name} name={name} type={type} value={value} onChange={onChange} className={inputClass} />
      )}
      {error && <p className="mt-1 font-body text-body-sm text-on-error-surface">{error}</p>}
    </div>
  );
}

const EMPTY = { code: "", name: "", venue: "", category: "", starts_at: "", price: "", seats_available: "" };

export default function EventForm({ event, onClose, onSaved }) {
  const [form, setForm] = useState(() =>
    event
      ? {
          code: event.code,
          name: event.name,
          venue: event.venue,
          category: event.category,
          starts_at: toLocalInput(event.starts_at),
          price: String(event.price),
          seats_available: String(event.seats_available),
        }
      : EMPTY
  );
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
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

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const validate = () => {
    const errors = {};
    for (const k of ["code", "name", "venue", "category", "starts_at", "price", "seats_available"]) {
      if (!String(form[k]).trim()) errors[k] = ["This field is required."];
    }
    if (form.price !== "" && (isNaN(Number(form.price)) || Number(form.price) < 0))
      errors.price = ["Enter a valid price (0 or more)."];
    if (form.seats_available !== "" && (!/^\d+$/.test(form.seats_available) || Number(form.seats_available) < 0))
      errors.seats_available = ["Enter a whole number of seats (0 or more)."];
    return errors;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;

    const payload = {
      code: form.code.trim(),
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category,
      starts_at: new Date(form.starts_at).toISOString(),
      price: form.price,
      seats_available: Number(form.seats_available),
    };

    setSubmitting(true);
    try {
      if (event) await updateEvent(event.id, payload);
      else await createEvent(payload);
      onSaved();
      onClose();
    } catch (err) {
      const { message, fieldErrors: serverErrors } = normalizeApiError(err);
      setFieldErrors(serverErrors);
      setFormError(Object.keys(serverErrors).length ? "" : message);
    } finally {
      setSubmitting(false);
    }
  };

  const fp = (name, label, type = "text") => ({
    name, label, type,
    value: form[name],
    onChange: set(name),
    error: fieldErrors[name]?.[0],
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-form-title"
        ref={dialogRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="neu-lg max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-md border border-outline-variant bg-surface-container p-6 shadow-xl focus:outline-none"
      >
        <h2 id="event-form-title" className="font-headline text-headline-lg text-on-surface">
          {event ? "Edit event" : "Add event"}
        </h2>
        <form onSubmit={onSubmit} className="mt-4 space-y-4">
          {formError && (
            <div role="alert" className="flex items-center gap-2 rounded border border-on-error-surface bg-error-surface px-3 py-2 font-body text-body-sm text-on-error-surface">{formError}</div>
          )}
          <Field {...fp("code", "Code")} />
          <Field {...fp("name", "Name")} />
          <Field {...fp("venue", "Venue")} />
          <Field {...fp("category", "Category", "select")} options={["", ...CATEGORIES]} />
          <Field {...fp("starts_at", "Date & time", "datetime-local")} />
          <Field {...fp("price", "Price", "number")} />
          <Field {...fp("seats_available", "Seats available", "number")} />
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="rounded border border-outline-variant px-4 py-2 font-label text-label-lg text-on-surface-variant transition-colors hover:border-outline hover:text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="neu-btn rounded bg-primary px-4 py-2 font-label text-label-lg text-on-primary transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface-container disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Saving…" : "Save event"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
