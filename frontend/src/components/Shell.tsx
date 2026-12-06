import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { api } from "../api/endpoints";
import type { SessionUser } from "../api/types";
import { homeFor, useAuth } from "../auth/AuthContext";
import { useAsync, useOnline } from "../lib/hooks";
import { REQUESTS_CHANGED, sectionsFor, subPageFor, useBack, type Section } from "../lib/nav";
import { LicenceBadge } from "./StatusBadge";
import { Icon, LogoMark } from "./ui";

const ROLE_LABEL = { client: "Client", pilot: "Pilot", admin: "Admin" } as const;

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "")).toUpperCase() || "?";
}

/** Count bubble on a section. The number is also said in words for screen readers. */
function CountBadge({ n, className }: { n: number | undefined; className: string }) {
  if (!n) return null;
  return (
    <span className={className}>
      {n > 99 ? "99+" : n}
      <span className="sr-only"> pending</span>
    </span>
  );
}

function AccountMenu({ user }: { user: SessionUser }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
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
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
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
      <button
        type="button"
        ref={button}
        className="account-btn"
        aria-expanded={open}
        aria-controls="account-menu"
        aria-label={`Account: ${user.name}, ${ROLE_LABEL[user.role]}`}
        onClick={() => setOpen((o) => !o)}
      >
        <span className="avatar" aria-hidden="true">
          {initials(user.name)}
        </span>
        <span className="account-text" aria-hidden="true">
          <span className="account-name">{firstName}</span>
          <span className="account-role">{ROLE_LABEL[user.role]}</span>
        </span>
        <span className="account-chevron" aria-hidden="true">
          <Icon name="chevronDown" size={16} />
        </span>
      </button>
      {open && (
        <div className="menu" id="account-menu">
          <div className="menu-id">
            <span className="avatar avatar-lg" aria-hidden="true">
              {initials(user.name)}
            </span>
            <div className="menu-id-text">
              <p className="menu-name">{user.name}</p>
              <p className="muted menu-email">{user.email}</p>
              <p className="menu-role">{ROLE_LABEL[user.role]} account</p>
            </div>
          </div>
          {user.role === "pilot" && user.licenceStatus && (
            <div className="menu-licence">
              <LicenceBadge status={user.licenceStatus} />
            </div>
          )}
          <button
            type="button"
            className="menu-item"
            onClick={async () => {
              // Leave the protected page first, so it does not bounce the visitor to the login page.
              navigate("/", { replace: true });
              await logout();
            }}
          >
            <Icon name="logout" /> Log out
          </button>
        </div>
      )}
    </div>
  );
}

/** Pilot's primary action in the desktop header. Locked: still opens the page, which says why. */
function PublishAction({ section }: { section: Section }) {
  return (
    <NavLink to={section.to} className={({ isActive }) => `btn btn-sm ${isActive ? "btn-secondary" : "btn-primary"} publish-action`}>
      <Icon name={section.locked ? "lock" : "plus"} /> Publish a flight
      {section.locked && <span className="sr-only"> (licence not verified yet)</span>}
    </NavLink>
  );
}

export function Shell() {
  const { user } = useAuth();
  const online = useOnline();
  const loc = useLocation();
  const main = useRef<HTMLElement>(null);
  const sections = sectionsFor(user);
  const sub = subPageFor(loc.pathname, user?.role);
  const back = useBack(sub?.parent ?? (user ? homeFor(user.role) : "/"));
  const logoTarget = user ? homeFor(user.role) : "/";
  const tabs = sections.length > 1;

  // Pending seat requests for the pilot's badge, refreshed on each page change and after a decision.
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const bump = () => setTick((t) => t + 1);
    window.addEventListener(REQUESTS_CHANGED, bump);
    return () => window.removeEventListener(REQUESTS_CHANGED, bump);
  }, []);
  const isPilot = user?.role === "pilot";
  const { data: pending } = useAsync(
    () => (isPilot ? api.pilotBookings("pending").then((l) => l.length) : Promise.resolve(0)),
    [isPilot, loc.pathname, tick],
  );
  const countFor = (s: Section) => (s.to === "/pilot/requests" ? pending : undefined);

  // After a page change, keyboard focus goes back to the top of the content.
  useEffect(() => {
    window.scrollTo(0, 0);
    main.current?.focus({ preventScroll: true });
  }, [loc.pathname]);

  return (
    <div className={`app${sub ? " is-sub" : ""}${tabs ? " has-tabs" : ""}${user === null ? " is-guest" : ""}`}>
      <a className="skip-link" href="#main" onClick={(e) => { e.preventDefault(); main.current?.focus(); }}>
        Skip to content
      </a>
      <header className="topbar">
        <div className="topbar-inner">
          {sub && (
            <button type="button" className="btn btn-icon btn-ghost topbar-back" onClick={back} aria-label="Back">
              <Icon name="arrowLeft" size={22} />
            </button>
          )}
          <Link to={logoTarget} className="logo" aria-label="FlightShare, home">
            <LogoMark /> <span className="logo-word">FlightShare</span>
          </Link>
          {sub && (
            <p className="topbar-title" aria-hidden="true">
              {sub.title}
            </p>
          )}

          {sections.length > 0 && (
            <nav aria-label="Main" className="topnav">
              {sections
                .filter((s) => !s.action)
                .map((s) => (
                  <NavLink key={s.to} to={s.to} end={s.to === "/"} className={({ isActive }) => `navlink${isActive ? " active" : ""}`}>
                    <Icon name={s.icon} />
                    <span>{s.label}</span>
                    <CountBadge n={countFor(s)} className="nav-count" />
                  </NavLink>
                ))}
            </nav>
          )}

          <div className="topbar-actions">
            {user === undefined ? null : user ? (
              <>
                {sections
                  .filter((s) => s.action)
                  .map((s) => (
                    <PublishAction key={s.to} section={s} />
                  ))}
                <AccountMenu user={user} />
              </>
            ) : (
              <>
                {loc.pathname !== "/login" && (
                  <Link to="/login" className="btn btn-ghost btn-sm">
                    Log in
                  </Link>
                )}
                {loc.pathname !== "/signup" && (
                  <Link to="/signup" className="btn btn-primary btn-sm">
                    Sign up
                  </Link>
                )}
              </>
            )}
          </div>
        </div>
      </header>

      {!online && (
        <div className="offline-banner" role="status">
          <Icon name="alert" /> You are offline. Actions that need the server are not available.
        </div>
      )}

      <main id="main" className="main" tabIndex={-1} ref={main}>
        <Outlet />
      </main>

      <footer className="footer">FlightShare is a course project. Payments run in test mode: no real money is taken.</footer>

      {tabs && (
        <nav aria-label="Main, mobile" className="tabbar">
          {sections.map((s) => (
            <NavLink key={s.to} to={s.to} end={s.to === "/"} className={({ isActive }) => `tab${isActive ? " active" : ""}`}>
              <span className="tab-icon">
                <Icon name={s.locked ? "lock" : s.icon} size={22} />
                <CountBadge n={countFor(s)} className="tab-count" />
              </span>
              <span className="tab-label">
                {s.label}
                {s.locked && <span className="sr-only"> (licence not verified yet)</span>}
              </span>
            </NavLink>
          ))}
        </nav>
      )}
    </div>
  );
}
