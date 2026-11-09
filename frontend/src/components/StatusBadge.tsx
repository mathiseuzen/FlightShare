import type { BookingStatus, LicenceStatus } from "../api/types";
import type { FlightState } from "../lib/format";
import { Icon, type IconName, type Tone } from "./ui";

// Every status is text plus an icon, never colour alone (NFR6). Labels come from screens.md, section 3.

interface BadgeProps {
  tone: Tone | "neutral";
  icon: IconName;
  children: string;
}

export function Badge({ tone, icon, children }: BadgeProps) {
  return (
    <span className={`badge badge-${tone}`}>
      <Icon name={icon} size={16} />
      <span>{children}</span>
    </span>
  );
}

const LICENCE: Record<LicenceStatus, BadgeProps> = {
  pending: { tone: "warning", icon: "clock", children: "Licence: pending" },
  verified: { tone: "success", icon: "shield", children: "Licence: verified" },
  refused: { tone: "danger", icon: "x", children: "Licence: rejected" },
};

export function LicenceBadge({ status }: { status: LicenceStatus }) {
  return <Badge {...LICENCE[status]} />;
}

const FLIGHT: Record<FlightState, BadgeProps> = {
  upcoming: { tone: "info", icon: "plane", children: "Upcoming" },
  departed: { tone: "warning", icon: "plane", children: "Departed" },
  completed: { tone: "success", icon: "check", children: "Completed" },
  cancelled: { tone: "danger", icon: "x", children: "Cancelled" },
};

export function FlightBadge({ state }: { state: FlightState }) {
  return <Badge {...FLIGHT[state]} />;
}

const BOOKING: Record<BookingStatus, BadgeProps> = {
  pending: { tone: "warning", icon: "clock", children: "Waiting for the pilot" },
  approved: { tone: "warning", icon: "ticket", children: "Approved: to pay" },
  paid: { tone: "success", icon: "check", children: "Paid" },
  rejected: { tone: "danger", icon: "x", children: "Rejected" },
  cancelled: { tone: "neutral", icon: "x", children: "Cancelled" },
};

export function BookingBadge({ status }: { status: BookingStatus }) {
  return <Badge {...BOOKING[status]} />;
}
