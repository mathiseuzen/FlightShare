import { useEffect, useRef, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { toApiError } from "../api/client";
import { homeFor, useAuth } from "../auth/AuthContext";
import { subPageFor, useBack } from "../lib/nav";

// ---- Icons: always next to a text label, never alone (NFR6) ----

const ICONS = {
  check: <path d="M5 13l4 4L19 7" />,
  x: <path d="M6 6l12 12M18 6L6 18" />,
  alert: <path d="M12 3L2 21h20L12 3zM12 10v5M12 18v.01" />,
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 8v.01" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  plane: <path d="M3 11l18-7-7 18-2.5-7.5L3 11z" />,
  refresh: <path d="M4 4v6h6M20 20v-6h-6M5.5 14A7 7 0 0019 16M18.5 10A7 7 0 005 8" />,
  pin: (
    <>
      <path d="M12 21s7-6.2 7-11a7 7 0 10-14 0c0 4.8 7 11 7 11z" />
      <circle cx="12" cy="10" r="2.5" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4 4-6 8-6s8 2 8 6" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-4-4" />
    </>
  ),
  list: <path d="M8 6h12M8 12h12M8 18h12M4 6v.01M4 12v.01M4 18v.01" />,
  seat: <path d="M7 4v9a3 3 0 003 3h7M7 13H5M17 16v4M10 20h8" />,
  shield: <path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6l8-3zM9 12l2 2 4-4" />,
  arrowLeft: <path d="M19 12H5M11 18l-6-6 6-6" />,
  arrowRight: <path d="M5 12h14M13 6l6 6-6 6" />,
  chevronDown: <path d="M6 9l6 6 6-6" />,
  chevronRight: <path d="M9 6l6 6-6 6" />,
  plus: <path d="M12 5v14M5 12h14" />,
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c0-3.3 2.9-5.5 6.5-5.5s6.5 2.2 6.5 5.5M16 4.6a3.5 3.5 0 010 6.8M18 14.8c2 .7 3.5 2.4 3.5 5.2" />
    </>
  ),
  logout: <path d="M15 4h3a2 2 0 012 2v12a2 2 0 01-2 2h-3M10 17l5-5-5-5M15 12H3" />,
  lock: (
    <>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 018 0v4" />
    </>
  ),
  inbox: <path d="M3 13h5l1.5 3h5l1.5-3h5M5.5 5h13l2.5 8v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5l2.5-8z" />,
  ticket: <path d="M4 6h16a1 1 0 011 1v3a2 2 0 000 4v3a1 1 0 01-1 1H4a1 1 0 01-1-1v-3a2 2 0 000-4V7a1 1 0 011-1zM14 7v2M14 11v2M14 15v2" />,
  gauge: <path d="M3.5 17a9 9 0 1117 0M12 14l4-4" />,
  fuel: <path d="M12 3s6 6.5 6 11a6 6 0 01-12 0c0-4.5 6-11 6-11z" />,
  mail: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 7l9 6 9-6" />
    </>
  ),
  idCard: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <circle cx="9" cy="11" r="2" />
      <path d="M6 16c.5-1.3 1.6-2 3-2s2.5.7 3 2M14 10h4M14 14h3" />
    </>
  ),
  sliders: (
    <>
      <path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1" />
      <circle cx="15" cy="6" r="2" />
      <circle cx="9" cy="12" r="2" />
      <circle cx="17" cy="18" r="2" />
    </>
  ),
  route: <path d="M6 19a2 2 0 100-4 2 2 0 000 4zM18 9a2 2 0 100-4 2 2 0 000 4zM8 17h8a3 3 0 000-6H8a3 3 0 010-6h8" />,
} as const;

export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <svg
      className="icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {ICONS[name]}
    </svg>
  );
}

// ---- Messages ----

export type Tone = "info" | "success" | "warning" | "danger" | "promo";

const TONE_ICON: Record<Tone, IconName> = {
  info: "info",
  success: "check",
  warning: "alert",
  danger: "alert",
  promo: "plane",
};

/** An info or warning message with an icon (mockups.md, Components). */
export function Banner({ tone = "info", children, role }: { tone?: Tone; children: ReactNode; role?: "alert" | "status" }) {
  return (
    <div className={`banner banner-${tone}`} role={role}>
      <Icon name={TONE_ICON[tone]} />
      <div className="banner-body">{children}</div>
    </div>
  );
}

/** "Test mode: no real money" banner (S13, S25). */
export function TestModeBanner({ children }: { children: ReactNode }) {
  return (
    <div className="test-banner">
      <Icon name="shield" />
      <span>{children}</span>
    </div>
  );
}

/** Short success message at the top of a page. Keyboard focus moves to it (States, mockups.md). */
export function Notice({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return (
    <div className="banner banner-success" role="status" tabIndex={-1} ref={ref}>
      <Icon name="check" />
      <div className="banner-body">{children}</div>
    </div>
  );
}

// ---- Loading, empty and error states ----

export function Spinner({ label = "Loading" }: { label?: string }) {
  return (
    <span className="spinner-wrap" role="status">
      <span className="spinner" aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </span>
  );
}

/** Skeleton cards for lists. Search must answer in under 3 seconds (NFR2). */
export function ListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="stack" role="status" aria-busy="true">
      <span className="sr-only">Loading</span>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="card skeleton-card" aria-hidden="true">
          <div className="skeleton skeleton-line w60" />
          <div className="skeleton skeleton-line w40" />
          <div className="skeleton skeleton-line w80" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ children, action, icon = "info", title }: { children: ReactNode; action?: ReactNode; icon?: IconName; title?: string }) {
  return (
    <div className="card empty">
      <span className="empty-icon">
        <Icon name={icon} size={24} />
      </span>
      {title && <h2 className="empty-title">{title}</h2>}
      <p className="muted">{children}</p>
      {action}
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const e = toApiError(error);
  return (
    <div className="card error-state" role="alert">
      <p className="error-title">
        <Icon name="alert" /> <strong>Something went wrong.</strong>
      </p>
      <p className="muted">{e.status === 0 ? "Check your connection and try again." : e.message}</p>
      {onRetry && (
        <button type="button" className="btn btn-secondary" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

/**
 * "Back" on sub pages, shown on desktop (the phone top bar has its own). Uses the app history when
 * there is some, so it returns to My bookings or Requests as well as to the results.
 */
export function BackButton() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const back = useBack(subPageFor(pathname, user?.role)?.parent ?? (user ? homeFor(user.role) : "/"));
  return (
    <button type="button" className="btn btn-ghost btn-sm back-btn hide-phone" onClick={back}>
      <Icon name="arrowLeft" /> Back
    </button>
  );
}

/** Title, optional subtitle and actions: the same block at the top of every page. */
export function PageHeader({ title, subtitle, action }: { title: ReactNode; subtitle?: ReactNode; action?: ReactNode }) {
  return (
    <header className="page-header">
      <div className="page-heading">
        <h1>{title}</h1>
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
      </div>
      {action && <div className="page-actions">{action}</div>}
    </header>
  );
}

/** The FlightShare mark: a paper plane with one fold line, one colour (placeholder until the logo is drawn). */
export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg className="logo-mark" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <rect className="lm-bg" width="32" height="32" rx="8" />
      <path className="lm-plane" d="M6 17.5 26.5 7.5 21.25 25 17.5 19.75 11.25 22z" />
      <path className="lm-fold" d="M26 8 13 18.5 11.25 22" />
    </svg>
  );
}
