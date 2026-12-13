import { useEffect, useState } from "react";

export function useTheme() {
  const [dark, setDark] = useState(
    () => localStorage.getItem("theme") === "dark"
  );
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("theme", dark ? "dark" : "light");
  }, [dark]);
  return [dark, setDark];
}

export default function ThemeToggle() {
  const [dark, setDark] = useTheme();
  return (
    <button
      type="button"
      onClick={() => setDark((d) => !d)}
      aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
      className="rounded-md px-3 py-2 text-sm font-medium text-on-surface-variant hover:bg-surface-elevated focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      {dark ? "Light" : "Dark"}
    </button>
  );
}
