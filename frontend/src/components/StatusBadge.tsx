import type { BookingStatus, LicenceStatus, Payout, RefundStatus } from "../api/types";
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

const BOOKING: Record<BookingStatus, BadgeProps> = {
  held: { tone: "warning", icon: "clock", children: "Held" },
  confirmed: { tone: "success", icon: "check", children: "Confirmed" },
  expired: { tone: "neutral", icon: "x", children: "Expired" },
  cancelled: { tone: "danger", icon: "x", children: "Cancelled" },
};

export const bookingLabel = (s: BookingStatus) => BOOKING[s].children;

export function BookingBadge({ status, suffix }: { status: BookingStatus; suffix?: string }) {
  const b = BOOKING[status];
  return (
    <Badge tone={b.tone} icon={b.icon}>
      {suffix ? `${b.children} ${suffix}` : b.children}
    </Badge>
  );
}

const REFUND: Record<RefundStatus, BadgeProps> = {
  not_required: { tone: "neutral", icon: "info", children: "Refund: not required" },
  pending: { tone: "warning", icon: "clock", children: "Refund: pending" },
  refunded: { tone: "success", icon: "check", children: "Refund: refunded" },
  failed: { tone: "danger", icon: "refresh", children: "Refund: failed, we are retrying" },
};

export function RefundBadge({ status }: { status: RefundStatus }) {
  return <Badge {...REFUND[status]} />;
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

export function PayoutBadge({ status }: { status: Payout["status"] }) {
  return status === "paid" ? (
    <Badge tone="success" icon="check">
      Paid (simulated)
    </Badge>
  ) : (
    <Badge tone="warning" icon="clock">
      Waiting for arrival
    </Badge>
  );
}
