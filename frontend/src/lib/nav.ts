import { useNavigate } from "react-router-dom";
import type { Role, SessionUser } from "../api/types";
import type { IconName } from "../components/ui";

/** A top-level section of a role: header link on desktop, bottom tab on a phone. */
export interface Section {
  to: string;
  label: string;
  icon: IconName;
  /** Shown as the header's primary button on desktop instead of a link (pilot "Publish"). */
  action?: boolean;
  /** Reachable, but the page explains why it cannot be used yet (pilot without a verified licence). */
  locked?: boolean;
}

/** Sections by role (screens.md, section 1). The server checks the role too (FR6). */
export function sectionsFor(user: SessionUser | null | undefined): Section[] {
  switch (user?.role) {
    case "client":
      return [
        { to: "/search", label: "Search", icon: "search" },
        { to: "/bookings", label: "My bookings", icon: "ticket" },
      ];
    case "pilot":
      return [
        { to: "/pilot/aircraft", label: "My aircraft", icon: "plane" },
        { to: "/pilot/requests", label: "Requests", icon: "inbox" },
        { to: "/pilot/publish", label: "Publish", icon: "plus", action: true, locked: user.licenceStatus !== "verified" },
      ];
    case "admin":
      return [{ to: "/admin/licences", label: "Licence checks", icon: "shield" }];
    default:
      return [];
  }
}

export interface SubPage {
  /** Short title for the phone top bar. */
  title: string;
  /** Where "Back" goes when there is no in-app history (a link opened directly). */
  parent: string;
}

/** Pages below a section: they get a back button. Every other page is a section root. */
export function subPageFor(pathname: string, role?: Role): SubPage | null {
  const path = pathname.replace(/\/+$/, "");
  if (path === "/search/results") return { title: "Search results", parent: "/search" };
  if (/^\/flights\/[^/]+$/.test(path)) return { title: "Flight details", parent: role === "pilot" ? "/pilot/requests" : "/search" };
  if (path === "/pilot/aircraft/new") return { title: "New aircraft", parent: "/pilot/aircraft" };
  return null;
}

/** Goes back in the app history when there is some, else to `fallback`. */
export function useBack(fallback: string): () => void {
  const navigate = useNavigate();
  return () => {
    // React Router keeps the history index in history.state; 0 means this page opened the tab.
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
    if (idx > 0) navigate(-1);
    else navigate(fallback);
  };
}

/** Fired after a pilot approves or rejects a request, so the header badge refreshes at once. */
export const REQUESTS_CHANGED = "flightshare:requests-changed";
