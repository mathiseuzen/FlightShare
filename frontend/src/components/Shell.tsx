import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { homeFor, useAuth } from "../auth/AuthContext";
import type { SessionUser } from "../api/types";
import { useMockUsed, useOnline } from "../lib/hooks";
import { Icon, type IconName } from "./ui";

interface NavItem {
  to: string;
  label: string;
  icon: IconName;
}

/** Links by role (screens.md, section 1). The server checks the role too (FR6). */
function linksFor(user: SessionUser | null | undefined): NavItem[] {
  switch (user?.role) {
    case "client":
      return [
        { to: "/search", label: "Search", icon: "search" },
        { to: "/bookings", label: "My bookings", icon: "list" },
      ];
    case "pilot":
      return [
        { to: "/pilot/flights", label: "My flights", icon: "plane" },
        { to: "/pilot/aircraft", label: "My aircraft", icon: "seat" },
      ];
    case "admin":
      return [
        { to: "/admin/licences", label: "Licence checks", icon: "shield" },
        { to: "/admin/refunds", label: "Refund alerts", icon: "refresh" },
      ];
    default:
      // Logged out: no links next to the logo. The "Sign up" button on the right is the entry point.
      return [];
  }
}

function PublishButton({ user }: { user: SessionUser }) {
  if (user.licenceStatus !== "verified") {
    return (
      <>
        <button type="button" className="btn btn-primary" disabled aria-describedby="publish-hint">
          Publish a flight
        </button>
        <span id="publish-hint" className="sr-only">
          Available once your licence is verified.
        </span>
      </>
    );
  }
  return (
    <Link to="/pilot/publish" className="btn btn-primary">
      Publish a flight
    </Link>
  );
}

function AccountMenu({ user }: { user: SessionUser }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const { logout } = useAuth();
  const navigate = useNavigate();
  const loc = useLocation();

  useEffect(() => setOpen(false), [loc.pathname]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const firstName = user.name.split(/\s+/)[0] ?? user.name;

  return (
    <div className="account" ref={box}>
      <button type="button" className="btn btn-secondary account-btn" aria-expanded={open} aria-controls="account-menu" onClick={() => setOpen((o) => !o)}>
        <Icon name="user" /> <span className="account-name">{firstName}</span> <span aria-hidden="true">&#9662;</span>
      </button>
      {open && (
        <div className="menu" id="account-menu">
          <p className="menu-id">
            {user.name}
            <br />
            <span className="muted">{user.email}</span>
          </p>
          {user.role !== "admin" && (
            <Link to="/settings" className="menu-item">
              Settings
            </Link>
          )}
          <button
            type="button"
            className="menu-item"
            onClick={async () => {
              await logout();
              navigate("/", { replace: true });
            }}
          >
            Log out
          </button>
        </div>
      )}
    </div>
  );
}

export function Shell() {
  const { user } = useAuth();
  const online = useOnline();
  const mockUsed = useMockUsed();
  const loc = useLocation();
  const main = useRef<HTMLElement>(null);
  const links = linksFor(user);
  const logoTarget = user ? homeFor(user.role) : "/";

  // After a page change, keyboard focus goes back to the top of the content.
  useEffect(() => {
    window.scrollTo(0, 0);
    main.current?.focus({ preventScroll: true });
  }, [loc.pathname]);

  return (
    <div className="app">
      <a className="skip-link" href="#main" onClick={(e) => { e.preventDefault(); main.current?.focus(); }}>
        Skip to content
      </a>
      <header className="topbar">
        <div className="topbar-inner">
          <Link to={logoTarget} className="logo" aria-label="FlightShare, home">
            <Icon name="plane" size={22} /> FlightShare
          </Link>
          {links.length > 0 && (
            <nav aria-label="Main" className="topnav">
              {links.map((l) => (
                <NavLink key={l.to} to={l.to} className={({ isActive }) => `navlink${isActive ? " active" : ""}`}>
                  {l.label}
                </NavLink>
              ))}
            </nav>
          )}
          <div className="topbar-right">
            {user === undefined ? null : user ? (
              <>
                {user.role === "pilot" && (
                  <span className="hide-phone">
                    <PublishButton user={user} />
                  </span>
                )}
                <AccountMenu user={user} />
              </>
            ) : (
              <Link to="/signup" className="btn btn-primary">
                Sign up
              </Link>
            )}
          </div>
        </div>
      </header>

      {!online && (
        <div className="offline-banner" role="status">
          <Icon name="alert" /> You are offline. Actions that need the server are not available.
        </div>
      )}
      {mockUsed.length > 0 && (
        <div className="dev-banner" role="note">
          <strong>Demo data.</strong> The back-end does not serve {mockUsed.length === 1 ? "this route" : "these routes"} yet, so the browser simulates{" "}
          {mockUsed.length === 1 ? "it" : "them"}: <code>{mockUsed.join(", ")}</code>. Nothing is saved on the server.
        </div>
      )}

      <main id="main" className="main" tabIndex={-1} ref={main}>
        <Outlet />
      </main>

      <footer className="footer">FlightShare is a course project. Payments run in test mode: no real money is taken.</footer>

      {user && (
      <nav aria-label="Main, mobile" className="bottombar">
        {links.map((l) => (
          <NavLink key={l.to} to={l.to} className={({ isActive }) => `bottom-item${isActive ? " active" : ""}`}>
            <Icon name={l.icon} size={22} />
            <span>{l.label}</span>
          </NavLink>
        ))}
        {user?.role === "pilot" && (
          user.licenceStatus === "verified" ? (
            <NavLink to="/pilot/publish" className={({ isActive }) => `bottom-item${isActive ? " active" : ""}`}>
              <Icon name="check" size={22} />
              <span>Publish</span>
            </NavLink>
          ) : (
            <span className="bottom-item disabled" aria-disabled="true">
              <Icon name="check" size={22} />
              <span>Publish (locked)</span>
            </span>
          )
        )}
      </nav>
      )}
    </div>
  );
}
