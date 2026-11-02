// Every call the front-end makes, in one place. Paths and bodies follow docs/api.md.
//
// "built" routes are served by the back-end today (docs/api-reference.md).
// "planned" routes are in the contract but not served yet: they go through `planned`,
// which falls back to the browser-side simulation in mock.ts (development only).

import { ApiError, query, request } from "./client";
import * as mock from "./mock";
import type {
  AdminPilot,
  Aircraft,
  Airport,
  ArrivalCheckResult,
  Booking,
  Flight,
  LicenceStatus,
  NearestAirport,
  PaymentSession,
  PilotFlight,
  PublishRequest,
  Quote,
  QuoteRequest,
  RefundAlert,
  Role,
  SessionUser,
} from "./types";

/** True when the server answered "unknown route": the contract route is not built yet. */
function isMissingRoute(e: unknown): boolean {
  return e instanceof ApiError && e.status === 404 && e.code === "NOT_FOUND" && e.message === "No such route";
}

async function planned<T>(method: "GET" | "POST" | "PUT" | "DELETE", path: string, body: unknown, fallback: () => Promise<T>): Promise<T> {
  try {
    return await request<T>(method, path, body);
  } catch (e) {
    if (mock.MOCKS_ENABLED && isMissingRoute(e)) {
      mock.noteMockUsed(`${method} ${path.replace(/\d+/g, ":id")}`);
      return fallback();
    }
    throw e;
  }
}

export interface SignupBody {
  email: string;
  password: string;
  name: string;
  role: Exclude<Role, "admin">;
  licenceNumber?: string;
  licenceType?: string;
  licenceExpiresAt?: string;
}

export const api = {
  // ---- Auth (built) ----
  me: () => request<SessionUser>("GET", "/api/auth/me", undefined, { quiet401: true }),
  login: (email: string, password: string) =>
    request<SessionUser>("POST", "/api/auth/login", { email, password }, { quiet401: true }),
  signup: (body: SignupBody) => request<SessionUser>("POST", "/api/auth/signup", body, { quiet401: true }),
  logout: () => request<void>("POST", "/api/auth/logout", undefined, { quiet401: true }),

  // ---- Airports (built) ----
  airports: (q: string) => request<Airport[]>("GET", `/api/airports${query({ q })}`),
  airport: (code: string) => request<Airport>("GET", `/api/airports/${encodeURIComponent(code.toUpperCase())}`),
  nearestAirport: (lat: number, lng: number) => request<NearestAirport>("GET", `/api/airports/nearest${query({ lat, lng })}`),

  // ---- Aircraft (built) ----
  aircraft: () => request<Aircraft[]>("GET", "/api/aircraft"),
  createAircraft: (body: { registration: string; model: string; cruiseSpeedKmh: number; fuelBurnLitresPerHour: number }) =>
    request<Aircraft>("POST", "/api/aircraft", body),

  // ---- Flights (built) ----
  searchFlights: (destination: string, departure?: string) =>
    request<Flight[]>("GET", `/api/flights${query({ destination: destination.toUpperCase(), departure: departure?.toUpperCase() })}`),
  flight: (id: number) => request<Flight>("GET", `/api/flights/${id}`),
  quote: (body: QuoteRequest) => request<Quote>("POST", "/api/flights/quote", body),
  publishFlight: async (body: PublishRequest) => {
    const flight = await request<Flight>("POST", "/api/flights", body);
    if (mock.MOCKS_ENABLED) mock.rememberPublishedFlight(flight);
    return flight;
  },

  // ---- Admin (built) ----
  adminPilots: (status?: LicenceStatus) => request<AdminPilot[]>("GET", `/api/admin/pilots${query({ status })}`),
  decideLicence: (id: number, decision: "verified" | "refused") =>
    request<{ id: number; licenceStatus: LicenceStatus }>("POST", `/api/admin/pilots/${id}/licence`, { decision }),

  // ---- Bookings and payment (planned) ----
  bookings: () => planned<Booking[]>("GET", "/api/bookings", undefined, () => mock.listBookings()),
  createBooking: (flightId: number, seats: number) =>
    planned<Booking>("POST", `/api/flights/${flightId}/bookings`, { seats }, () => mock.createBooking(flightId, seats)),
  createPayment: (bookingId: number) =>
    planned<PaymentSession>("POST", `/api/bookings/${bookingId}/payment`, undefined, () => mock.createPayment(bookingId)),
  /** Cancels a confirmed booking (refund) or releases a held one (no charge). */
  cancelBooking: (bookingId: number) =>
    planned<Booking>("POST", `/api/bookings/${bookingId}/cancel`, undefined, () => mock.cancelBooking(bookingId)),

  // ---- Pilot flight management (planned) ----
  pilotFlights: () => planned<PilotFlight[]>("GET", "/api/pilot/flights", undefined, () => mock.listPilotFlights()),
  cancelFlight: (id: number) => planned<PilotFlight>("POST", `/api/flights/${id}/cancel`, undefined, () => mock.cancelFlight(id)),
  endFlight: (id: number) => planned<PilotFlight>("POST", `/api/flights/${id}/end`, undefined, () => mock.endFlight(id)),
  arrivalCheck: (id: number, lat: number, lng: number) =>
    planned<ArrivalCheckResult>("POST", `/api/flights/${id}/arrival-check`, { lat, lng }, () => mock.arrivalCheck(id, lat, lng)),

  // ---- Account (planned) ----
  saveSettings: (currency: string) =>
    planned<{ currency: string }>("PUT", "/api/me/settings", { currency }, () => mock.saveSettings(currency)),
  deleteAccount: (password: string) =>
    planned<void>("DELETE", "/api/me", { password }, () => mock.deleteAccount(password)),

  // ---- Admin refunds (planned) ----
  refundAlerts: () => planned<RefundAlert[]>("GET", "/api/admin/refund-alerts", undefined, () => mock.listRefundAlerts()),
  retryRefund: (id: number) =>
    planned<void>("POST", `/api/admin/refund-alerts/${id}/retry`, undefined, () => mock.retryRefund(id)),
};

/** Simulated card entry, used only when no Stripe key is set. Never reaches the server. */
export const mockCard = { pay: mock.payWithMockCard };
