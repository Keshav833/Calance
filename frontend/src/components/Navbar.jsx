import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import ThemeToggle from "./ThemeToggle";
import { Button } from "./ui";

const linkClass = ({ isActive }) =>
  `relative py-gutter-xs font-label text-label-lg transition-colors duration-200 ${
    isActive ? "text-on-surface" : "text-on-surface-variant hover:text-on-surface"
  }`;

const BrandMark = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
    <rect x="2" y="2" width="20" height="20" rx="6" fill="var(--color-surface-container)" stroke="var(--color-outline-variant)" strokeWidth="1.5" />
    <path d="M8 14.5C8 11.4624 10.4624 9 13.5 9H16.5" stroke="var(--color-primary)" strokeWidth="2" strokeLinecap="round" />
    <circle cx="8" cy="15" r="1.5" fill="var(--color-on-surface)" />
  </svg>
);

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <header className="glass-header sticky top-0 z-30 h-header-height border-b border-outline-variant">
      <nav className="mx-auto flex h-full max-w-7xl flex-wrap items-center justify-between gap-gutter-lg px-gutter-lg md:px-gutter-2xl">
        <div className="flex items-center gap-gutter-2xl">
          <Link to="/" className="flex items-center gap-gutter-sm rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
            <BrandMark />
            <span className="font-headline text-title-lg tracking-tight text-on-surface">Cadence</span>
          </Link>

          {isAuthenticated && (
            <div className="hidden items-center gap-gutter-xl sm:flex">
              <NavLink to="/" end className={linkClass}>
                {({ isActive }) => (
                  <>
                    <span className="font-label text-label-lg">Explore Events</span>
                    {isActive && <span className="absolute inset-x-0 -bottom-1 h-0.5 rounded-full bg-primary" aria-hidden="true" />}
                  </>
                )}
              </NavLink>
              <NavLink to="/bookings" className={linkClass}>
                <span className="font-label text-label-lg">My Bookings</span>
              </NavLink>
            </div>
          )}
        </div>

        <div className="flex items-center gap-gutter-md">
          <ThemeToggle />
          {isAuthenticated ? (
            <>
              {isAdmin && (
                <Link
                  to="/admin"
                  className="hidden items-center gap-gutter-xs rounded-full border border-outline-variant bg-surface-container px-gutter-md py-gutter-xs font-label text-label-md text-on-surface-variant transition-colors hover:border-outline hover:text-on-surface sm:inline-flex"
                >
                  Admin
                </Link>
              )}
              <div className="flex items-center gap-gutter-sm rounded-full border border-outline-variant bg-surface-container py-gutter-xs pl-gutter-xs pr-gutter-md">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-outline-variant bg-surface-elevated font-label text-label-md text-on-surface">
                  {user?.username?.slice(0, 2).toUpperCase()}
                </span>
                <span className="hidden font-label text-label-md text-on-surface-variant md:inline">{user?.username}</span>
              </div>
              <Button variant="secondary" onClick={handleLogout}>Logout</Button>
            </>
          ) : (
            <>
              <Link to="/login" className="rounded font-label text-label-lg text-primary hover:text-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                Login
              </Link>
              <Button onClick={() => navigate("/register")}>Register</Button>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
