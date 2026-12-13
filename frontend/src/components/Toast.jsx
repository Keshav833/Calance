import { useEffect } from "react";

export default function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(onClose, 4000);
    return () => clearTimeout(timer);
  }, [toast, onClose]);

  if (!toast) return null;
  const styles =
    toast.type === "error"
      ? "bg-error-surface text-on-error-surface"
      : "bg-primary text-on-primary";
  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-4 right-4 z-50 rounded-md px-4 py-3 text-sm font-medium text-white shadow-lg ${styles}`}
    >
      {toast.message}
      <button
        type="button"
        onClick={onClose}
        aria-label="Dismiss"
        className="ml-3 font-bold underline"
      >
        ×
      </button>
    </div>
  );
}
