import { Link, NavLink, Outlet, useParams } from "react-router-dom";
import { Camera } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { useAuth } from "../../features/auth/AuthProvider";

export function AppShell() {
  const { user, signOut } = useAuth();
  const { eventId } = useParams();
  const [menuOpen, setMenuOpen] = useState(false);
  const [online, setOnline] = useState(navigator.onLine);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-md px-3 py-2 text-sm font-medium ${
      isActive
        ? "bg-accent-subtle text-accent"
        : "text-text-secondary hover:bg-surface-muted hover:text-text-primary"
    }`;

  return (
    <div className="min-h-screen bg-background font-sans text-text-primary">
      <header className="h-16 border-b border-border bg-surface">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="text-lg font-semibold text-text-primary">
            <span className="flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-md bg-accent text-accent-foreground">
                <Camera className="size-4" aria-hidden="true" />
              </span>
              GrabPic
            </span>
          </Link>
          {!online ? (
            <p className="ml-auto mr-3 rounded-full bg-warning-subtle px-3 py-1 text-xs font-medium text-warning" role="status">
              Offline
            </p>
          ) : null}
          <button
            type="button"
            className="min-h-11 min-w-11 rounded-md border border-border px-3 text-sm sm:hidden"
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            Menu
          </button>
          <nav className="hidden items-center gap-1 sm:flex" aria-label="Primary">
            <NavLink to="/" className={navClass} end>
              Home
            </NavLink>
            {user ? (
              <>
                <NavLink to="/events" className={navClass} end>
                  My events
                </NavLink>
                <NavLink to="/events/new" className={navClass}>
                  Create event
                </NavLink>
                {eventId ? (
                  <>
                    <NavLink to={`/events/${eventId}`} className={navClass}>
                      Overview
                    </NavLink>
                    <NavLink to={`/events/${eventId}/upload`} className={navClass}>
                      Upload photos
                    </NavLink>
                    <NavLink to={`/events/${eventId}/my-photos`} className={navClass}>
                      My Photos
                    </NavLink>
                  </>
                ) : null}
                <button
                  type="button"
                  className="min-h-11 rounded-md px-3 text-sm font-medium text-text-secondary hover:bg-surface-muted"
                  onClick={() => void signOut()}
                >
                  Sign out
                </button>
              </>
            ) : (
              <NavLink to="/auth" className={navClass}>
                Sign in
              </NavLink>
            )}
          </nav>
        </div>
      </header>
      {menuOpen ? (
        <nav
          id="mobile-navigation"
          className="border-b border-border bg-surface p-4 sm:hidden"
          aria-label="Mobile"
        >
          <div className="mx-auto flex max-w-7xl flex-col gap-1">
            <NavLink to="/" className={navClass} onClick={() => setMenuOpen(false)}>
              Home
            </NavLink>
            {user ? (
              <>
                <NavLink
                  to="/events"
                  className={navClass}
                  end
                  onClick={() => setMenuOpen(false)}
                >
                  My events
                </NavLink>
                <NavLink
                  to="/events/new"
                  className={navClass}
                  onClick={() => setMenuOpen(false)}
                >
                  Create event
                </NavLink>
                {eventId ? (
                  <>
                    <NavLink to={`/events/${eventId}`} className={navClass}>
                      Overview
                    </NavLink>
                    <NavLink to={`/events/${eventId}/upload`} className={navClass}>
                      Upload photos
                    </NavLink>
                    <NavLink to={`/events/${eventId}/my-photos`} className={navClass}>
                      My Photos
                    </NavLink>
                  </>
                ) : null}
                <button
                  type="button"
                  className="min-h-11 rounded-md px-3 text-left text-sm font-medium text-text-secondary"
                  onClick={() => {
                    setMenuOpen(false);
                    void signOut();
                  }}
                >
                  Sign out
                </button>
              </>
            ) : (
              <NavLink to="/auth" className={navClass}>
                Sign in
              </NavLink>
            )}
          </div>
        </nav>
      ) : null}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <Outlet />
      </main>
    </div>
  );
}

export function PageFrame({
  title,
  description,
  children,
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold sm:text-3xl">{title}</h1>
        {description ? (
          <div className="mt-2 max-w-prose text-sm text-text-secondary">
            {description}
          </div>
        ) : null}
      </header>
      {children}
    </div>
  );
}
