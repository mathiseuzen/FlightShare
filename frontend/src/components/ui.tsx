import { useEffect, useRef, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { toApiError } from "../api/client";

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

export function EmptyState({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="card empty">
      <p>{children}</p>
      {action}
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const e = toApiError(error);
  return (
    <div className="card error-state" role="alert">
      <p>
        <strong>Something went wrong.</strong>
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

export function BackLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="back-link">
      <span aria-hidden="true">&lsaquo;</span> {children}
    </Link>
  );
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: ReactNode; action?: ReactNode }) {
  return (
    <div className="page-header">
      <div>
        <h1>{title}</h1>
        {subtitle && <p className="muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
