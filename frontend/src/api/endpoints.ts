// Every call the front-end makes, in one place. Only the routes the back-end serves today
// (docs/api-reference.md). A feature whose route does not exist yet has no screen.

import { query, request } from "./client";
import type {
  AdminPilot,
  Aircraft,
  Airport,
  Booking,
  BookingStatus,
  Flight,
  LicenceStatus,
  NearestAirport,
  PublishRequest,
  Quote,
  QuoteRequest,
  Role,
  SessionUser,
} from "./types";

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
  // ---- Auth ----
  me: () => request<SessionUser>("GET", "/api/auth/me", undefined, { quiet401: true }),
  login: (email: string, password: string) =>
    request<SessionUser>("POST", "/api/auth/login", { email, password }, { quiet401: true }),
  signup: (body: SignupBody) => request<SessionUser>("POST", "/api/auth/signup", body, { quiet401: true }),
  logout: () => request<void>("POST", "/api/auth/logout", undefined, { quiet401: true }),

  // ---- Airports ----
  airports: (q: string) => request<Airport[]>("GET", `/api/airports${query({ q })}`),
  airport: (code: string) => request<Airport>("GET", `/api/airports/${encodeURIComponent(code.toUpperCase())}`),
  nearestAirport: (lat: number, lng: number) => request<NearestAirport>("GET", `/api/airports/nearest${query({ lat, lng })}`),

  // ---- Aircraft (pilot) ----
  aircraft: () => request<Aircraft[]>("GET", "/api/aircraft"),
  createAircraft: (body: { registration: string; model: string; cruiseSpeedKmh: number; fuelBurnLitresPerHour: number }) =>
    request<Aircraft>("POST", "/api/aircraft", body),

  // ---- Flights ----
  searchFlights: (destination: string, departure?: string) =>
    request<Flight[]>("GET", `/api/flights${query({ destination: destination.toUpperCase(), departure: departure?.toUpperCase() })}`),
  flight: (id: number) => request<Flight>("GET", `/api/flights/${id}`),
  quote: (body: QuoteRequest) => request<Quote>("POST", "/api/flights/quote", body),
  publishFlight: (body: PublishRequest) => request<Flight>("POST", "/api/flights", body),

  // ---- Seat requests ----
  requestSeats: (flightId: number, seatNumbers: number[]) => request<Booking>("POST", `/api/flights/${flightId}/bookings`, { seatNumbers }),
  myBookings: () => request<Booking[]>("GET", "/api/bookings"),
  cancelBooking: (id: number) => request<Booking>("POST", `/api/bookings/${id}/cancel`),
  startPayment: (id: number) => request<{ url: string }>("POST", `/api/bookings/${id}/payment`),
  // Checks the payment directly with Stripe, so the booking is updated even without the webhook.
  syncPayment: (id: number) => request<{ id: number; status: BookingStatus }>("POST", `/api/bookings/${id}/payment/sync`),
  pilotBookings: (status?: BookingStatus) => request<Booking[]>("GET", `/api/pilot/bookings${query({ status })}`),
  decideBooking: (id: number, decision: "approve" | "reject") => request<Booking>("POST", `/api/bookings/${id}/${decision}`),

  // ---- Admin ----
  adminPilots: (status?: LicenceStatus) => request<AdminPilot[]>("GET", `/api/admin/pilots${query({ status })}`),
  decideLicence: (id: number, decision: "verified" | "refused") =>
    request<{ id: number; licenceStatus: LicenceStatus }>("POST", `/api/admin/pilots/${id}/licence`, { decision }),
};
