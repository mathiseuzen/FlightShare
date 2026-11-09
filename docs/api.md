# API contract

The contract between the back-end (`backend/`) and the front-end (`frontend/`). Both sides build against this file. Routes that are not here do not exist yet.

Status: **proposed**, to validate with Antoine (front-end) and Mathis (back-end). Routes marked ✅ are built and tested in `backend/`. Requirement IDs (FR, NFR) refer to [srs.md](../srs.md).

Full input and output of every route already built: [api-reference.md](api-reference.md).

Demo accounts and demo data: [backend/README.md](../backend/README.md#demo-data). Admins are only created by the seed, never by sign-up.

## Conventions

- Base path: `/api`. Example: `GET /api/flights`.
- Data format: JSON in and out. Dates are ISO 8601 in UTC (`2026-12-02T09:30:00Z`). Money is an integer in cents, with the currency code next to it (`{ "amount": 12350, "currency": "EUR" }`).
- Login: session cookie (`httpOnly`). The front-end sends it on every request, no token handling in the browser.
- Errors use the same shape everywhere:

```json
{ "error": { "code": "SEATS_UNAVAILABLE", "message": "Only 2 seats left" } }
```

- Status codes: `200` read or update, `201` created, `400` bad input, `401` not logged in, `403` wrong role, `404` not found, `409` conflict (for example no seats left), `422` business rule refused (for example price outside ±30%).
- Each role only reaches its own routes (FR6): `client`, `pilot`, `admin`.

## Auth and account

| Method | Path | Role | Purpose | Req |
|--------|------|------|---------|-----|
| POST | `/api/auth/signup` ✅ | public | `{ email, password, name, role }` with `role` = `client` or `pilot`. A pilot also sends `licenceNumber`, `licenceType` (`LAPL`, `PPL`, `CPL`, `ATPL`) and `licenceExpiresAt` (ISO date, in the future). Password: 8 characters or more. Returns `201` with the user and logs in. `409 ALREADY_EXISTS` if the email or licence is taken. A new pilot has `licenceStatus: "pending"`. | FR1 |
| POST | `/api/auth/login` ✅ | public | `{ email, password }`. Sets the session cookie and returns `{ id, email, name, role, licenceStatus }`. The front-end shows the pilot or client screens from `role`. | FR1 |
| POST | `/api/auth/logout` ✅ | any | Ends the session. `204`. | FR1 |
| GET | `/api/auth/me` ✅ | any | Current user and role, or `401` if not logged in | FR1, FR6 |
| PUT | `/api/me/settings` | any | Sets the display currency (`EUR` by default). Not yet in the SRS. | none |

## Airports and aircraft

| Method | Path | Role | Purpose | Req |
|--------|------|------|---------|-----|
| GET | `/api/airports?q=` ✅ | any | Search airports by code, name or city, ignoring case, accents and punctuation, each typed word matching the start of a word (max 20). Returns `[{ code, name, city, latitude, longitude, country }]`. | FR8 |
| GET | `/api/airports/:code` ✅ | any | One French airport by ICAO code. `404 AIRPORT_NOT_FOUND` if unknown or outside France. | FR8 |
| GET | `/api/airports/nearest?lat=&lng=` ✅ | any | Nearest airport to the device position, with `distanceKm`, among the airports already in our database. The position is not stored. | FR3, NFR7 |
| GET | `/api/aircraft` ✅ | pilot | The pilot's aircraft list | FR2 |
| POST | `/api/aircraft` ✅ | pilot | `{ registration, model, cruiseSpeedKmh, fuelBurnLitresPerHour }`. Returns `201` with the aircraft. | FR2 |

## Flights

| Method | Path | Role | Purpose | Req |
|--------|------|------|---------|-----|
| GET | `/api/flights?destination=&departure=` ✅ | any | Search future published flights. `destination` is required, `departure` is optional. Both are ICAO codes (from location or typed by hand). | FR3, FR7 |
| GET | `/api/flights/:id` ✅ | any | One flight (shape below) | FR7 |
| POST | `/api/flights/quote` ✅ | pilot | `{ departureCode, destinationCode, aircraftId, seats }`. Returns `{ distanceKm, suggestedPrice, minPrice, maxPrice }`, shown in the publishing form before submit. | FR4 |
| POST | `/api/flights` ✅ | pilot | Same fields as the quote, plus `departureAt` (ISO date and time) and optional `priceCents`. Without `priceCents`, the suggested price is used. Outside ±30%: `422 PRICE_OUT_OF_RANGE`. Pilot not yet verified: `403 LICENCE_NOT_VERIFIED`. Returns `201` with the flight. | FR1, FR2, FR4 |
| POST | `/api/flights/:id/cancel` | pilot | Cancel the flight and refund every booked client in full | FR16 |
| POST | `/api/flights/:id/arrival-check` | pilot | Send the pilot's position. If the pilot is at the destination, the held payments are paid out (simulated). The position is not stored. | FR17, NFR7 |
| POST | `/api/flights/:id/end` | pilot | "End of flight" button, enabled only after the departure time. Same payout as the arrival check. | FR17 |

A flight cannot be edited after publication (FR2). There is no PUT route for flights.

Flight shape returned by the search, the detail and the publication:

```json
{
  "id": 1,
  "departure": { "code": "LFPN", "name": "Toussus-le-Noble", "city": "Toussus-le-Noble" },
  "destination": { "code": "LFMN", "name": "Nice Côte d'Azur", "city": "Nice" },
  "departureAt": "2026-11-04T09:57:37.461Z",
  "aircraft": { "model": "Robin DR400", "registration": "F-GDEM" },
  "pilot": { "name": "Paul Pilot" },
  "seats": 3,
  "seatsLeft": 3,
  "distanceKm": 689,
  "price": { "amount": 7947, "currency": "EUR" },
  "status": "published"
}
```

Price formula (FR4): flight time = distance / cruise speed, fuel cost = time × consumption × fuel price, suggested price per passenger = fuel cost / (seats + 1). The `+ 1` is the pilot's own share. Fuel price is fixed by hand for now (`FUEL_PRICE_CENTS_PER_LITRE`, default 2.90 €/L).

## Seat requests

Payment after approval is proposed (2026-11-09, to confirm with the team, [status.md](status.md#decided)): a client requests seats, the pilot approves or rejects, the client pays an approved request through Stripe Checkout (test mode).

| Method | Path | Role | Purpose | Req |
|--------|------|------|---------|-----|
| POST | `/api/flights/:id/bookings` ✅ | client | Request seats: `{ "seats": 2 }`. Returns `201` with a `pending` booking. `409 SEATS_UNAVAILABLE` if more than `seatsLeft`, `422 FLIGHT_NOT_BOOKABLE` if cancelled, completed or departed. | FR5, FR15 |
| GET | `/api/bookings` ✅ | client | The client's own requests and their status | FR5 |
| POST | `/api/bookings/:id/cancel` ✅ | client | Cancel an own `pending`, `approved` or `paid` request before departure. A `paid` request is refunded in full through Stripe first (`502 REFUND_FAILED` if Stripe refuses). Partial refunds: open. | FR10, FR14 |
| GET | `/api/pilot/bookings?status=` ✅ | pilot | Requests on the pilot's own flights, with `client: { name }` | FR5 |
| POST | `/api/bookings/:id/approve` ✅ | pilot | Approve a `pending` request. Seats are checked in the same transaction: `409 SEATS_UNAVAILABLE` if too few are left. | FR5, NFR4 |
| POST | `/api/bookings/:id/reject` ✅ | pilot | Reject a `pending` request | FR5 |
| POST | `/api/bookings/:id/payment` ✅ | client | Pay an `approved` request. Returns `201` with `{ "url" }`, the Stripe Checkout page to redirect to (test mode). Each call is an attempt, 3 max (`422 PAYMENT_ATTEMPTS_EXHAUSTED`). | FR9, FR13 |
| POST | `/api/bookings/:id/payment/sync` ✅ | client | Ask Stripe whether the Checkout session of an own `approved` request is paid. If so, the request moves to `paid` and the payment is stored. Returns `200` with `{ id, status, refundStatus }`, unchanged if not paid. Works without the webhook. | FR9, FR12 |
| POST | `/api/webhooks/stripe` ✅ | Stripe only | Receives Stripe events, signature checked. A paid `checkout.session.completed` moves `approved` to `paid`. Duplicates change nothing. Not called by the front-end. | FR12 |

Booking statuses: `pending`, `approved`, `paid`, `rejected`, `cancelled`. `approved` and `paid` seats count in `seatsLeft`. Shape and errors: [api-reference.md](api-reference.md#bookings-seat-requests).

## Admin

| Method | Path | Role | Purpose | Req |
|--------|------|------|---------|-----|
| GET | `/api/admin/pilots?status=pending` ✅ | admin | Pilots and their licence. `status` is optional: `pending`, `verified` or `refused`. | FR1 |
| POST | `/api/admin/pilots/:id/licence` ✅ | admin | `{ "decision": "verified" }` or `"refused"`. Only a verified pilot can publish. | FR1 |
| GET | `/api/admin/refund-alerts` | admin | Refunds that failed (FR14) | FR14 |

## Open points

- Departure time format and time zone: to confirm with Antoine for the display.
- Aircraft consumption check: the pilot enters it, the rule is still open (see [status.md](status.md)).
- Refund amounts for a client cancellation: open (see [ideas.md](ideas.md)).
- Whether the admin routes are part of the front-end or a separate page: to decide.
