import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import ThemeToggle from "./ThemeToggle";
import { Button } from "./ui";

const linkClass = ({ isActive }) =>
  `rounded-md px-3 py-2 font-label text-label-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
    isActive ? "bg-surface-elevated text-primary" : "text-on-surface-variant hover:bg-surface-elevated hover:text-on-surface"
  }`;

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <header className="border-b border-outline-variant bg-surface-container">
      <nav className="mx-auto flex h-header-height max-w-6xl flex-wrap items-center justify-between gap-3 px-gutter-lg">
        <Link to="/" className="font-headline text-headline-md text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded">
          TicketBook
        </Link>

        <div className="flex flex-wrap items-center gap-1">
          <NavLink to="/" end className={linkClass}>Events</NavLink>
          {isAuthenticated && <NavLink to="/bookings" className={linkClass}>My Bookings</NavLink>}
          {isAdmin && <NavLink to="/admin" className={linkClass}>Admin</NavLink>}
        </div>

        <div className="flex items-center gap-3">
          <ThemeToggle />
          {isAuthenticated ? (
            <>
              <span className="font-body text-body-sm text-on-surface-variant">{user?.username}</span>
              <Button variant="secondary" onClick={handleLogout}>Logout</Button>
            </>
          ) : (
            <>
              <Link to="/login" className="font-label text-label-md text-primary hover:text-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded">
                Login
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 font-label text-label-lg text-on-primary hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface-container"
              >
                Register
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
