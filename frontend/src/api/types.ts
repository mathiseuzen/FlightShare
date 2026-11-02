// Shapes of the API. Built routes follow docs/api-reference.md.
// Shapes marked "proposed" belong to routes the back-end has not built yet
// (docs/api.md): they are the front-end's assumption, to confirm with the back-end.

export type Role = "client" | "pilot" | "admin";
export type LicenceStatus = "pending" | "verified" | "refused";

export interface SessionUser {
  id: number;
  email: string;
  name: string;
  role: Role;
  licenceStatus: LicenceStatus | null;
}

/** Money is an integer in cents with its currency code. */
export interface Money {
  amount: number;
  currency: string;
}

export interface Airport {
  code: string;
  name: string;
  city: string;
  latitude: number;
  longitude: number;
  country: string;
}

export interface NearestAirport extends Airport {
  distanceKm: number;
}

export interface AirportRef {
  code: string;
  name: string;
  city: string;
}

export interface Aircraft {
  id: number;
  pilotId: number;
  registration: string;
  model: string;
  cruiseSpeedKmh: number;
  fuelBurnLitresPerHour: number;
}

export type FlightStatus = "published" | "cancelled" | "completed";

export interface Flight {
  id: number;
  departure: AirportRef;
  destination: AirportRef;
  departureAt: string;
  aircraft: { model: string; registration: string };
  pilot: { name: string };
  seats: number;
  seatsLeft: number;
  distanceKm: number;
  price: Money;
  status: FlightStatus;
}

export interface Quote {
  distanceKm: number;
  suggestedPrice: Money;
  minPrice: Money;
  maxPrice: Money;
}

export interface QuoteRequest {
  departureCode: string;
  destinationCode: string;
  aircraftId: number;
  seats: number;
}

export interface PublishRequest extends QuoteRequest {
  departureAt: string;
  priceCents?: number;
}

// ---- Proposed shapes (routes not built yet) ----

export interface Payout {
  status: "waiting" | "paid";
  amount: Money;
  arrivalAt: string | null;
}

/** Proposed: GET /api/pilot/flights. A flight plus what the pilot needs to manage it. */
export interface PilotFlight extends Flight {
  bookedSeats: number;
  bookingsCount: number;
  payout: Payout | null;
}

export type BookingStatus = "held" | "confirmed" | "expired" | "cancelled";
export type RefundStatus = "not_required" | "pending" | "refunded" | "failed";

/** Proposed: GET /api/bookings. */
export interface Booking {
  id: number;
  flight: Flight;
  seats: number;
  pricePerPassenger: Money;
  total: Money;
  status: BookingStatus;
  refundStatus: RefundStatus;
  holdExpiresAt: string | null;
  cancelledBy: "client" | "pilot" | null;
  refundAmount: Money | null;
  /** Payment tries left while the hold is valid (3 at the start, FR13). */
  paymentAttemptsLeft: number;
  createdAt: string;
}

/** Proposed: answer of POST /api/bookings/:id/payment. */
export interface PaymentSession {
  clientSecret: string;
  attemptsLeft: number;
}

export interface AdminPilot {
  id: number;
  email: string;
  name: string;
  licenceNumber: string;
  licenceType: string;
  licenceExpiresAt: string;
  licenceStatus: LicenceStatus;
}

/** Proposed: GET /api/admin/refund-alerts. */
export interface RefundAlert {
  id: number;
  bookingId: number;
  amount: Money;
  failedAt: string;
  retries: number;
}

export interface ArrivalCheckResult {
  arrived: boolean;
}
