import { useEffect, useRef, useState } from "react";
import { Icon } from "./ui";

export const HOLD_MINUTES = 15;
const HOLD_MS = HOLD_MINUTES * 60 * 1000;

export function useRemainingMs(expiresAt: string | null): number {
  const target = expiresAt ? new Date(expiresAt).getTime() : 0;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!expiresAt) return;
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [expiresAt]);
  return expiresAt ? Math.max(0, target - now) : 0;
}

export function formatCountdown(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

interface HoldTimerProps {
  expiresAt: string | null;
  onExpire?: () => void;
  /** Text only, no progress bar (booking lists). */
  compact?: boolean;
}

/**
 * Countdown from 15:00 with a progress bar (FR11). Screen readers hear it only at
 * 5 minutes, 1 minute and expiry, not every second (accessibility rules).
 */
export function HoldTimer({ expiresAt, onExpire, compact }: HoldTimerProps) {
  const remaining = useRemainingMs(expiresAt);
  const [announcement, setAnnouncement] = useState("");
  const announced = useRef({ five: false, one: false, expired: false });
  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;

  useEffect(() => {
    if (!expiresAt) return;
    const a = announced.current;
    if (remaining <= 0) {
      if (!a.expired) {
        a.expired = true;
        setAnnouncement("Your hold has expired. Your seats were released.");
        onExpireRef.current?.();
      }
    } else if (remaining <= 60_000) {
      if (!a.one) {
        a.one = true;
        a.five = true;
        setAnnouncement("1 minute left to pay.");
      }
    } else if (remaining <= 300_000 && !a.five) {
      a.five = true;
      setAnnouncement("5 minutes left to pay.");
    }
  }, [remaining, expiresAt]);

  if (!expiresAt) return null;
  const pct = Math.min(100, Math.max(0, (remaining / HOLD_MS) * 100));
  const urgent = remaining <= 60_000;

  return (
    <div className={`hold-timer${urgent ? " urgent" : ""}`}>
      <p className="hold-text">
        <Icon name="clock" /> Seats held: <strong>{formatCountdown(remaining)}</strong> left
      </p>
      {!compact && (
        <div className="progress" aria-hidden="true">
          <div className="progress-bar" style={{ width: `${pct}%` }} />
        </div>
      )}
      <div className="sr-only" role="status" aria-live="polite">
        {announcement}
      </div>
    </div>
  );
}
