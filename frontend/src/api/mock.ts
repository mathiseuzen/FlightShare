// Browser-side stand-in for the routes of docs/api.md that the back-end has not built yet
// (bookings, payment, cancellation, payout, settings, refund alerts).
//
// It only runs in development, and only when the real server answers "No such route"
// (see `planned` in endpoints.ts). As soon as the back-end serves a route, the real answer is used
// and nothing here is called. Set VITE_USE_MOCKS=0 to turn the simulation off completely.
//
// Data lives in sessionStorage, so it survives a page reload but not a new browser tab.

import { ApiError, request } from "./client";
import type {
  Airport,
  ArrivalCheckResult,
  Booking,
  Flight,
  Money,
  PaymentSession,
  PilotFlight,
  RefundAlert,
} from "./types";
import { distanceKm } from "../lib/geo";

export const MOCKS_ENABLED = import.meta.env.DEV && import.meta.env.VITE_USE_MOCKS !== "0";

const HOLD_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 3;
const KEY = "flightshare-mock-v1";

// ---- Which simulated routes were used (for the "demo data" banner) ----

const used = new Set<string>();
const listeners = new Set<() => void>();
let usedSnapshot: readonly string[] = [];

export function noteMockUsed(route: string): void {
  if (used.has(route)) return;
  used.add(route);
  usedSnapshot = [...used];
  listeners.forEach((l) => l());
}
export const subscribeMockUsed = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const getMockUsed = () => usedSnapshot;

// ---- Store ----

interface Store {
  nextBookingId: number;
  bookings: Booking[];
  pilotFlights: PilotFlight[];
  alerts: RefundAlert[];
  currency: string;
}

let memory: Store | null = null;

const iso = (ms: number) => new Date(ms).toISOString();
const eur = (amount: number): Money => ({ amount, currency: "EUR" });

function fakeFlight(id: number, dep: [string, string], dest: [string, string], departureAt: string, price: number, status: Flight["status"] = "published"): Flight {
  return {
    id,
    departure: { code: dep[0], name: dep[1], city: dep[1] },
    destination: { code: dest[0], name: dest[1], city: dest[1] },
    departureAt,
    aircraft: { model: "Cessna 172", registration: "F-GXYZ" },
    pilot: { name: "Jean Martin" },
    seats: 3,
    seatsLeft: 1,
    distanceKm: 520,
    price: eur(price),
    status,
  };
}

function seed(): Store {
  const now = Date.now();
  const day = 24 * 3600 * 1000;
  const upcoming = fakeFlight(9101, ["LFPG", "Paris Charles de Gaulle"], ["LFMN", "Nice Côte d'Azur"], iso(now + 5 * day), 8400);
  const cancelledByPilot = fakeFlight(9102, ["LFBO", "Toulouse Blagnac"], ["LFMN", "Nice Côte d'Azur"], iso(now + 3 * day), 6100, "cancelled");
  const past = fakeFlight(9103, ["LFBO", "Toulouse Blagnac"], ["LFPG", "Paris Charles de Gaulle"], iso(now - 6 * day), 9200, "completed");
  const base = { holdExpiresAt: null, paymentAttemptsLeft: MAX_ATTEMPTS, createdAt: iso(now - 8 * day) };
  const bookings: Booking[] = [
    { ...base, id: 1, flight: upcoming, seats: 2, pricePerPassenger: eur(8400), total: eur(16800), status: "confirmed", refundStatus: "not_required", cancelledBy: null, refundAmount: null },
    { ...base, id: 2, flight: cancelledByPilot, seats: 1, pricePerPassenger: eur(6100), total: eur(6100), status: "cancelled", refundStatus: "refunded", cancelledBy: "pilot", refundAmount: eur(6100) },
    { ...base, id: 3, flight: upcoming, seats: 1, pricePerPassenger: eur(8400), total: eur(8400), status: "cancelled", refundStatus: "failed", cancelledBy: "client", refundAmount: eur(8400) },
    { ...base, id: 4, flight: past, seats: 1, pricePerPassenger: eur(9200), total: eur(9200), status: "confirmed", refundStatus: "not_required", cancelledBy: null, refundAmount: null },
  ];

  const mk = (id: number, dep: string, dest: string, ms: number, price: number, seats: number, booked: number, status: Flight["status"], payout: PilotFlight["payout"]): PilotFlight => ({
    ...fakeFlight(id, [dep, dep], [dest, dest], iso(ms), price, status),
    seats,
    seatsLeft: seats - booked,
    bookedSeats: booked,
    bookingsCount: booked > 0 ? Math.max(1, booked - 1) : 0,
    payout,
  });
  const pilotFlights: PilotFlight[] = [
    mk(9001, "LFPN", "LFMN", now + 3 * day, 8400, 3, 2, "published", null),
    mk(9002, "LFBO", "LFMN", now - 2 * 3600 * 1000, 6100, 3, 2, "published", { status: "waiting", amount: eur(12200), arrivalAt: null }),
    mk(9003, "LFBO", "LFPG", now - 2 * day, 9200, 3, 3, "completed", { status: "paid", amount: eur(27600), arrivalAt: iso(now - 2 * day + 3600 * 1000) }),
  ];

  const alerts: RefundAlert[] = [
    { id: 1, bookingId: 3, amount: eur(8400), failedAt: iso(now - 3600 * 1000), retries: 2 },
    { id: 2, bookingId: 17, amount: eur(12200), failedAt: iso(now - 26 * 3600 * 1000), retries: 3 },
  ];

  return { nextBookingId: 100, bookings, pilotFlights, alerts, currency: "EUR" };
}

function load(): Store {
  if (memory) return memory;
  try {
    const raw = sessionStorage.getItem(KEY);
    if (raw) {
      memory = JSON.parse(raw) as Store;
      return memory;
    }
  } catch {
    /* storage may be blocked: keep the data in memory */
  }
  memory = seed();
  return memory;
}

function save(): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(memory));
  } catch {
    /* ignore */
  }
}

/** A hold that ran out becomes "expired" (FR11). */
function expireHolds(s: Store): void {
  const now = Date.now();
  for (const b of s.bookings) {
    if (b.status === "held" && b.holdExpiresAt && new Date(b.holdExpiresAt).getTime() <= now) {
      b.status = "expired";
      b.holdExpiresAt = null;
    }
  }
}

function findBooking(s: Store, id: number): Booking {
  const b = s.bookings.find((x) => x.id === id);
  if (!b) throw new ApiError(404, "BOOKING_NOT_FOUND", "No such booking.");
  return b;
}

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

// ---- Bookings and payment ----

export async function listBookings(): Promise<Booking[]> {
  const s = load();
  expireHolds(s);
  save();
  return clone([...s.bookings].sort((a, b) => b.id - a.id));
}

export async function createBooking(flightId: number, seats: number): Promise<Booking> {
  const s = load();
  expireHolds(s);
  const flight = await request<Flight>("GET", `/api/flights/${flightId}`);
  const taken = s.bookings
    .filter((b) => b.flight.id === flightId && (b.status === "held" || b.status === "confirmed"))
    .reduce((sum, b) => sum + b.seats, 0);
  const left = flight.seatsLeft - taken;
  if (seats < 1 || seats > left) {
    throw new ApiError(409, "SEATS_UNAVAILABLE", left > 0 ? `Only ${left} seat${left === 1 ? "" : "s"} left` : "No seat left");
  }
  const booking: Booking = {
    id: s.nextBookingId++,
    flight,
    seats,
    pricePerPassenger: flight.price,
    total: { amount: flight.price.amount * seats, currency: flight.price.currency },
    status: "held",
    refundStatus: "not_required",
    holdExpiresAt: iso(Date.now() + HOLD_MS),
    cancelledBy: null,
    refundAmount: null,
    paymentAttemptsLeft: MAX_ATTEMPTS,
    createdAt: iso(Date.now()),
  };
  s.bookings.push(booking);
  save();
  return clone(booking);
}

export async function createPayment(bookingId: number): Promise<PaymentSession> {
  const s = load();
  expireHolds(s);
  const b = findBooking(s, bookingId);
  if (b.status !== "held") throw new ApiError(409, "BOOKING_NOT_HELD", "This booking can no longer be paid.");
  save();
  return { clientSecret: `mock_secret_${b.id}`, attemptsLeft: b.paymentAttemptsLeft };
}

export interface MockPayResult {
  outcome: "confirmed" | "declined" | "expired";
  attemptsLeft: number;
}

/** Simulated card entry. 4000 0000 0000 0002 is declined, any other valid number is accepted. */
export async function payWithMockCard(bookingId: number, cardNumber: string): Promise<MockPayResult> {
  const s = load();
  expireHolds(s);
  const b = findBooking(s, bookingId);
  if (b.status !== "held") return { outcome: "expired", attemptsLeft: 0 };
  if (cardNumber.replace(/\s/g, "") === "4000000000000002") {
    b.paymentAttemptsLeft -= 1;
    if (b.paymentAttemptsLeft <= 0) {
      b.status = "expired"; // all tries failed: seats released, nothing charged (FR13)
      b.holdExpiresAt = null;
      save();
      return { outcome: "expired", attemptsLeft: 0 };
    }
    save();
    return { outcome: "declined", attemptsLeft: b.paymentAttemptsLeft };
  }
  b.status = "confirmed";
  b.holdExpiresAt = null;
  save();
  return { outcome: "confirmed", attemptsLeft: b.paymentAttemptsLeft };
}

export async function cancelBooking(bookingId: number): Promise<Booking> {
  const s = load();
  expireHolds(s);
  const b = findBooking(s, bookingId);
  if (b.status === "cancelled" || b.status === "expired") {
    throw new ApiError(409, "ALREADY_CANCELLED", "This booking is already cancelled.");
  }
  if (new Date(b.flight.departureAt).getTime() <= Date.now()) {
    throw new ApiError(422, "FLIGHT_DEPARTED", "The flight has already left.");
  }
  if (b.status === "held") {
    // Releasing a hold: nothing was captured.
    b.status = "cancelled";
    b.refundStatus = "not_required";
    b.holdExpiresAt = null;
  } else {
    b.status = "cancelled";
    b.refundStatus = "refunded";
    b.refundAmount = b.total; // placeholder: the real rule is still open (docs/ideas.md)
  }
  b.cancelledBy = "client";
  save();
  return clone(b);
}

// ---- Pilot ----

export async function listPilotFlights(): Promise<PilotFlight[]> {
  return clone([...load().pilotFlights].sort((a, b) => new Date(b.departureAt).getTime() - new Date(a.departureAt).getTime()));
}

/** Keeps a flight the pilot just published (the real POST worked), so the list can show it. */
export function rememberPublishedFlight(f: Flight): void {
  const s = load();
  if (s.pilotFlights.some((x) => x.id === f.id)) return;
  s.pilotFlights.push({ ...f, bookedSeats: f.seats - f.seatsLeft, bookingsCount: 0, payout: null });
  save();
}

function findFlight(s: Store, id: number): PilotFlight {
  const f = s.pilotFlights.find((x) => x.id === id);
  if (!f) throw new ApiError(404, "FLIGHT_NOT_FOUND", "No such flight.");
  return f;
}

export async function cancelFlight(id: number): Promise<PilotFlight> {
  const s = load();
  const f = findFlight(s, id);
  if (f.status !== "published" || new Date(f.departureAt).getTime() <= Date.now()) {
    throw new ApiError(422, "FLIGHT_NOT_CANCELLABLE", "Only an upcoming flight can be cancelled.");
  }
  f.status = "cancelled";
  save();
  return clone(f);
}

function complete(f: PilotFlight): void {
  f.status = "completed";
  f.payout = {
    status: "paid",
    amount: { amount: f.price.amount * f.bookedSeats, currency: f.price.currency },
    arrivalAt: iso(Date.now()),
  };
}

export async function endFlight(id: number): Promise<PilotFlight> {
  const s = load();
  const f = findFlight(s, id);
  if (new Date(f.departureAt).getTime() > Date.now()) {
    throw new ApiError(422, "FLIGHT_NOT_DEPARTED", "The flight has not left yet.");
  }
  if (f.status === "published") complete(f);
  save();
  return clone(f);
}

export async function arrivalCheck(id: number, lat: number, lng: number): Promise<ArrivalCheckResult> {
  const s = load();
  const f = findFlight(s, id);
  const airport = await request<Airport>("GET", `/api/airports/${f.destination.code}`).catch(() => null);
  const arrived = airport ? distanceKm(lat, lng, airport.latitude, airport.longitude) < 5 : false;
  if (arrived && f.status === "published") {
    complete(f);
    save();
  }
  return { arrived };
}

// ---- Account and admin ----

export async function saveSettings(currency: string): Promise<{ currency: string }> {
  const s = load();
  s.currency = currency;
  save();
  return { currency };
}

export async function deleteAccount(password: string): Promise<void> {
  if (!password) throw new ApiError(400, "INVALID_INPUT", "Password is required.");
}

export async function listRefundAlerts(): Promise<RefundAlert[]> {
  return clone(load().alerts);
}

export async function retryRefund(id: number): Promise<void> {
  const s = load();
  s.alerts = s.alerts.filter((a) => a.id !== id);
  save();
}
