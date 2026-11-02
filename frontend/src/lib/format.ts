import type { Flight, Money } from "../api/types";

/** "84 EUR", "84.50 EUR". Prices always carry their currency code (accessibility rules). */
export function formatMoney(m: Money): string {
  const whole = m.amount % 100 === 0;
  const n = (m.amount / 100).toLocaleString("en-GB", {
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return `${n} ${m.currency}`;
}

export function multiplyMoney(m: Money, factor: number): Money {
  return { amount: m.amount * factor, currency: m.currency };
}

/** Price field text ("84.5") to cents, or null when it is not a valid positive amount. */
export function parseAmountToCents(text: string): number | null {
  const t = text.trim().replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
  const cents = Math.round(parseFloat(t) * 100);
  return cents > 0 ? cents : null;
}

export function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2).replace(/\.00$/, "");
}

const time = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false });
const date = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short" });
const dateLong = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
const dateShort = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });

// Times are shown in the time zone of the device (open point in docs/api.md).
export const formatTime = (iso: string) => time.format(new Date(iso));
export const formatDate = (iso: string) => date.format(new Date(iso));
export const formatDateLong = (iso: string) => dateLong.format(new Date(iso));
export const formatDateShort = (iso: string) => dateShort.format(new Date(iso));
export const formatDateTime = (iso: string) => `${formatDate(iso)}, ${formatTime(iso)}`;

/** Local calendar day as YYYY-MM-DD, for date inputs and day comparisons. */
export function localDay(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export const todayInput = () => localDay(new Date());

/** "Paul Pilot" becomes "Paul P." Only first name and last initial are shown (NFR7). */
export function shortName(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length < 2) return parts[0] ?? "";
  return `${parts[0]} ${parts[parts.length - 1]![0]!.toUpperCase()}.`;
}

export type FlightState = "upcoming" | "departed" | "completed" | "cancelled";

/** Proposal in screens.md: computed from the departure time, the end of flight and cancellation. */
export function flightState(f: Pick<Flight, "status" | "departureAt">, now = Date.now()): FlightState {
  if (f.status === "cancelled") return "cancelled";
  if (f.status === "completed") return "completed";
  return new Date(f.departureAt).getTime() <= now ? "departed" : "upcoming";
}

export function seatsLabel(n: number): string {
  return n === 1 ? "1 seat" : `${n} seats`;
}

export function isIcaoCode(s: string): boolean {
  return /^[A-Za-z]{4}$/.test(s.trim());
}

/** Price limits shown under the price field (FR4). Returns an error text, or null when valid. */
export function priceRangeError(cents: number | null, min: Money, max: Money): string | null {
  if (cents === null) return "Enter a price.";
  if (cents < min.amount || cents > max.amount) {
    return `Choose a price between ${formatMoney(min)} and ${formatMoney(max)}.`;
  }
  return null;
}
