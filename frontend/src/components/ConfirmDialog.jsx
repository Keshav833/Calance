import { useEffect, useRef } from "react";

export default function ConfirmDialog({
  title,
  message,
  confirmLabel = "Confirm",
  danger = false,
  submitting = false,
  error = "",
  onConfirm,
  onClose,
}) {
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        ref={dialogRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="neu-lg w-full max-w-sm rounded-md border border-outline-variant bg-surface-container p-6 shadow-xl focus:outline-none"
      >
        <h2 id="confirm-title" className="font-headline text-headline-lg text-on-surface">{title}</h2>
        {message && <p className="mt-2 font-body text-body-md text-on-surface-variant">{message}</p>}
        {error && (
          <div role="alert" className="mt-3 rounded border border-on-error-surface bg-error-surface px-3 py-2 font-body text-body-sm text-on-error-surface">{error}</div>
        )}
        <div className="mt-5 flex justify-end gap-3">
          <button type="button" onClick={onClose} className="rounded border border-outline-variant px-4 py-2 font-label text-label-lg text-on-surface-variant transition-colors hover:border-outline hover:text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
            Back
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={submitting}
            className={`neu-btn rounded px-4 py-2 font-label text-label-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-container disabled:cursor-not-allowed disabled:opacity-60 ${
              danger
                ? "bg-on-error-surface text-surface-container hover:opacity-90 focus-visible:ring-on-error-surface"
                : "bg-primary text-on-primary hover:bg-primary-hover focus-visible:ring-primary"
            }`}
          >
            {submitting ? "Working…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
