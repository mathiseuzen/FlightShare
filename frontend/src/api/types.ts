// Shapes of the API, as served by the back-end today (docs/api-reference.md).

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
  /** Only on the detail: seat numbers already taken. */
  takenSeats?: number[];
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

export type BookingStatus = "pending" | "approved" | "paid" | "rejected" | "cancelled";

/** A seat request (FR5). Approved and paid requests take seats. `client` is only sent to the pilot. */
export interface Booking {
  id: number;
  flight: { id: number; departureCode: string; destinationCode: string; departureAt: string };
  client?: { name: string };
  seats: number;
  seatNumbers: number[];
  price: Money;
  total: Money;
  status: BookingStatus;
  refundStatus: "not_required" | "pending" | "refunded" | "failed";
  createdAt: string;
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
