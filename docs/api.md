# API contract

The contract between the back-end (`backend/`) and the front-end (`frontend/`). Both sides build against this file. Routes that are not here do not exist yet.

Status: **proposed**. To validate with Antoine (front-end) and Mathis (back-end) before the routes are coded. Requirement IDs (FR, NFR) refer to [srs.md](../srs.md).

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
| POST | `/api/auth/signup` | public | Create a client or a pilot. A pilot sends `licenceNumber`, checked with the French public API or manually. | FR1 |
| POST | `/api/auth/login` | public | Log in, sets the session cookie | FR1 |
| POST | `/api/auth/logout` | any | Ends the session | FR1 |
| GET | `/api/auth/me` | any | Current user and role | FR1, FR6 |
| PUT | `/api/me/settings` | any | Sets the display currency (`EUR` by default). Not yet in the SRS. | none |

## Airports and aircraft

| Method | Path | Role | Purpose | Req |
|--------|------|------|---------|-----|
| GET | `/api/airports?q=` | any | Search French airports from SIA AIP, with their country | FR8 |
| GET | `/api/aircraft` | pilot | The pilot's aircraft list | FR2 |
| POST | `/api/aircraft` | pilot | Add an aircraft with its fuel consumption | FR2 |

## Flights

| Method | Path | Role | Purpose | Req |
|--------|------|------|---------|-----|
| GET | `/api/flights?destination=&departure=` | any | Search flights. `departure` is an airport code, found from location or typed by hand. | FR3, FR7 |
| GET | `/api/flights/:id` | any | One flight: airport, destination, date, departure time, aircraft, seats left, price per passenger | FR7 |
| POST | `/api/flights` | pilot | Publish a flight: route, date, departure time, aircraft, seats, chosen price. The back-end returns the suggested price. A price outside ±30% is refused (422). | FR2, FR4 |
| POST | `/api/flights/:id/cancel` | pilot | Cancel the flight and refund every booked client in full | FR16 |
| POST | `/api/flights/:id/arrival-check` | pilot | Send the pilot's position. If the pilot is at the destination, the held payments are paid out (simulated). The position is not stored. | FR17, NFR7 |
| POST | `/api/flights/:id/end` | pilot | "End of flight" button, enabled only after the departure time. Same payout as the arrival check. | FR17 |

A flight cannot be edited after publication (FR2). There is no PUT route for flights.

## Bookings and payments

| Method | Path | Role | Purpose | Req |
|--------|------|------|---------|-----|
| POST | `/api/flights/:id/bookings` | client | Book seats: `{ "seats": 2 }`. Seats are held for 15 minutes, nothing is captured. Returns `201` with the booking, or `409` if not enough seats. | FR5, FR11 |
| POST | `/api/bookings/:id/payment` | client | Pay the held booking: creates the Stripe payment. Up to 3 attempts. | FR9, FR13 |
| GET | `/api/bookings` | client | The client's own bookings and their status | FR5 |
| POST | `/api/bookings/:id/cancel` | client | Cancel a confirmed booking. The refund amount follows the rules in [ideas.md](ideas.md), still open. | FR10, FR14 |
| POST | `/api/webhooks/stripe` | Stripe only | Receives Stripe events. Not called by the front-end. Duplicates are ignored. | FR12 |

Booking statuses: `held`, `confirmed`, `expired`, `cancelled`. Refund statuses: `not_required`, `pending`, `refunded`, `failed` (FR14).

## Admin

| Method | Path | Role | Purpose | Req |
|--------|------|------|---------|-----|
| GET | `/api/admin/pilots?status=pending` | admin | Pilots waiting for a manual licence check | FR1 |
| POST | `/api/admin/pilots/:id/licence` | admin | Accept or refuse a licence | FR1 |
| GET | `/api/admin/refund-alerts` | admin | Refunds that failed (FR14) | FR14 |

## Open points

- Departure time format and time zone: to confirm with Antoine for the display.
- Aircraft consumption check: the pilot enters it, the rule is still open (see [status.md](status.md)).
- Refund amounts for a client cancellation: open (see [ideas.md](ideas.md)).
- Whether the admin routes are part of the front-end or a separate page: to decide.
