# API reference (routes built in `backend/`)

Exhaustive list of the routes **currently served** by the back-end, written from the code in `backend/src/` (mounted in `app.ts`). Planned routes (flight cancel, arrival check, settings, refund alerts) are in [api.md](api.md) and are not served yet: they answer `404 NOT_FOUND`.

Update this file in the same pull request as any route change.

## Common rules

- Base URL in dev: `http://localhost:3000` (`PORT` to change). All paths start with `/api`.
- JSON in and out (`Content-Type: application/json`). Dates: ISO 8601 UTC. Money: integer cents.
- Login: cookie `sid` (`httpOnly`, `sameSite=lax`), set by signup and login. Sessions are in memory: a server restart logs everybody out.
- Access levels: **public** (no login), **any** (logged in, any role), or a role: `client`, `pilot`, `admin`.
- Error shape, always: `{ "error": { "code": "...", "message": "..." } }`.

### Errors that can happen on any route

| Status | Code | When |
|--------|------|------|
| 400 | `INVALID_JSON` | Body is not valid JSON |
| 400 | `INVALID_INPUT` | A field is missing, has the wrong type or is out of range (the message names the field) |
| 401 | `NOT_LOGGED_IN` | No valid session cookie (every route except health, signup, login, logout, the Stripe webhook, `GET /api/airports` and `GET /api/flights`) |
| 403 | `WRONG_ROLE` | Logged in, but the role is not allowed (message: `Only for: pilot`) |
| 404 | `NOT_FOUND` | Unknown route, or a non-numeric / `< 1` `:id` |
| 500 | `INTERNAL_ERROR` | Unexpected error |

The tables below list only the errors specific to each route.

### Summary

| # | Method | Path | Access |
|---|--------|------|--------|
| 1 | GET | `/api/health` | public |
| 2 | POST | `/api/auth/signup` | public |
| 3 | POST | `/api/auth/login` | public |
| 4 | POST | `/api/auth/logout` | public |
| 5 | GET | `/api/auth/me` | any |
| 6 | GET | `/api/airports` | public |
| 7 | GET | `/api/airports/nearest` | any |
| 8 | GET | `/api/airports/:code` | any |
| 9 | GET | `/api/aircraft` | pilot |
| 10 | POST | `/api/aircraft` | pilot |
| 11 | GET | `/api/flights` | public |
| 12 | GET | `/api/flights/:id` | any |
| 13 | POST | `/api/flights/quote` | pilot |
| 14 | POST | `/api/flights` | pilot (licence verified) |
| 15 | GET | `/api/admin/pilots` | admin |
| 16 | POST | `/api/admin/pilots/:id/licence` | admin |
| 17 | POST | `/api/flights/:id/bookings` | client |
| 18 | GET | `/api/bookings` | client |
| 19 | POST | `/api/bookings/:id/cancel` | client |
| 20 | GET | `/api/pilot/bookings` | pilot |
| 21 | POST | `/api/bookings/:id/approve` | pilot |
| 22 | POST | `/api/bookings/:id/reject` | pilot |
| 23 | POST | `/api/bookings/:id/payment` | client |
| 24 | POST | `/api/bookings/:id/payment/sync` | client |
| 25 | POST | `/api/webhooks/stripe` | Stripe (signature) |

## Shared shapes

**SessionUser**

```json
{ "id": 1, "email": "pilot@flightshare.test", "name": "Paul Pilot", "role": "pilot", "licenceStatus": "verified" }
```

`role`: `client` | `pilot` | `admin`. `licenceStatus`: `pending` | `verified` | `refused`, or `null` for non-pilots.

**Airport**

```json
{ "code": "LFPN", "name": "Toussus-le-Noble", "city": "Toussus-le-Noble", "latitude": 48.7525, "longitude": 2.1061, "country": "FR" }
```

**Aircraft**

```json
{ "id": 1, "pilotId": 2, "registration": "F-GDEM", "model": "Robin DR400", "cruiseSpeedKmh": 220, "fuelBurnLitresPerHour": 30 }
```

**Flight** (search, detail, publication)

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

`status`: `published` | `cancelled` | `completed`. `seatsLeft` is `seats` minus the seats of `approved` and `paid` bookings. Pending requests take no seat.

---

## Health

### 1. `GET /api/health`

- Access: public.
- Input: none.
- `200`: `{ "status": "ok" }`

## Auth

### 2. `POST /api/auth/signup`

- Access: public. Requirement: FR1.
- Body:

| Field | Type | Rule |
|-------|------|------|
| `email` | string | valid address, max 200, lower-cased |
| `password` | string | 8 to 200 characters |
| `name` | string | 1 to 100 characters |
| `role` | string | `client` or `pilot` (never `admin`) |
| `licenceNumber` | string | pilot only. 4 to 30 characters among `A-Z 0-9 . - /`, upper-cased |
| `licenceType` | string | pilot only. `LAPL`, `PPL`, `CPL` or `ATPL` |
| `licenceExpiresAt` | string | pilot only. ISO date, must be in the future |

- `201`: SessionUser, and the `sid` cookie is set. A new pilot has `licenceStatus: "pending"`.
- Errors: `409 ALREADY_EXISTS` (email or licence number already used).

### 3. `POST /api/auth/login`

- Access: public. Requirement: FR1.
- Body: `{ "email": string, "password": string }`.
- `200`: SessionUser, and the `sid` cookie is set.
- Errors: `401 BAD_CREDENTIALS` (unknown email or wrong password).

### 4. `POST /api/auth/logout`

- Access: public (no login check; does nothing if there is no session).
- Input: none.
- `204`, empty body. Deletes the session and clears the `sid` cookie.

### 5. `GET /api/auth/me`

- Access: any. Requirements: FR1, FR6.
- Input: none.
- `200`: SessionUser.

## Airports

Airports come from our database, filled by the seed from `backend/prisma/airports-fr.csv` (OurAirports, French airports with a 4-letter ICAO code). No external API is called.

### 6. `GET /api/airports`

- Access: public (no login, so visitors can search). Requirement: FR8.
- Query: `q` (optional text). Empty or missing: the first 20 airports by name.
  - Case, accents and punctuation are ignored: `compiegne` finds Compiègne, `saint aubin` finds Saint-Aubin.
  - Each typed word must start a word of the `code`, `name` or `city`: `par` and `lfp` work as the user types.
  - Ranking: exact `city` or `code` first, then `name` or `city` starting with the query, ties by `name`.
- `200`: array of Airport, at most 20, in ranking order. Empty array if nothing matches.

### 7. `GET /api/airports/nearest`

- Access: any. Requirements: FR3, NFR7 (the position is not stored).
- Query: `lat` (number, -90 to 90), `lng` (number, -180 to 180). Both required.
- `200`: Airport plus `distanceKm` (integer), the closest one among the airports already in our database.
- Errors: `404 NOT_FOUND` if the airport table is empty.

### 8. `GET /api/airports/:code`

- Access: any. Requirement: FR8.
- Path: `code`, 4-letter ICAO code (case-insensitive).
- `200`: Airport.
- Errors: `400 INVALID_INPUT` (not 4 letters), `404 AIRPORT_NOT_FOUND` (unknown or not in France).

## Aircraft

### 9. `GET /api/aircraft`

- Access: pilot. Requirement: FR2.
- Input: none.
- `200`: array of Aircraft owned by the logged-in pilot, sorted by `id`.

### 10. `POST /api/aircraft`

- Access: pilot. Requirement: FR2.
- Body:

| Field | Type | Rule |
|-------|------|------|
| `registration` | string | 1 to 10 characters, upper-cased |
| `model` | string | 1 to 60 characters |
| `cruiseSpeedKmh` | integer | 80 to 800 |
| `fuelBurnLitresPerHour` | number | 5 to 400 |

- `201`: Aircraft.

## Flights

### 11. `GET /api/flights`

- Access: public (no login, so visitors can search). Requirements: FR3, FR7.
- Query: `destination` (required, ICAO code), `departure` (optional, ICAO code).
- `200`: array of Flight, only `published` flights with a future `departureAt`, soonest first, at most 50.
- Note: codes are matched as stored; this route does not fetch unknown airports.

### 12. `GET /api/flights/:id`

- Access: any. Requirement: FR7.
- `200`: Flight.
- Errors: `404 NOT_FOUND`.

### 13. `POST /api/flights/quote`

- Access: pilot. Requirement: FR4.
- Body:

| Field | Type | Rule |
|-------|------|------|
| `departureCode` | string | ICAO code, different from `destinationCode` |
| `destinationCode` | string | ICAO code |
| `aircraftId` | integer | an aircraft of the logged-in pilot |
| `seats` | integer | 1 to 20 |

- `200`:

```json
{
  "distanceKm": 689,
  "suggestedPrice": { "amount": 7947, "currency": "EUR" },
  "minPrice": { "amount": 5563, "currency": "EUR" },
  "maxPrice": { "amount": 10331, "currency": "EUR" }
}
```

Prices are per passenger. Min and max are the suggestion ±30%.

- Errors: `404 AIRPORT_NOT_FOUND`, `404 AIRCRAFT_NOT_FOUND` (unknown, or belongs to another pilot).

### 14. `POST /api/flights`

- Access: pilot with `licenceStatus: "verified"`. Requirements: FR1, FR2, FR4.
- Body: the four fields of the quote, plus:

| Field | Type | Rule |
|-------|------|------|
| `departureAt` | string | ISO date and time, in the future |
| `priceCents` | integer | optional, 1 to 10 000 000. Default: the suggested price. Must be inside the min/max range |

- `201`: Flight. A published flight cannot be edited (FR2).
- Errors: `403 LICENCE_NOT_VERIFIED`, `404 AIRPORT_NOT_FOUND`, `404 AIRCRAFT_NOT_FOUND`, `422 PRICE_OUT_OF_RANGE`.

## Admin

All admin routes: role `admin` only.

### 15. `GET /api/admin/pilots`

- Requirement: FR1.
- Query: `status` (optional): `pending`, `verified` or `refused`. Not validated: any other value returns an empty array.
- `200`: array sorted by `id`:

```json
[{ "id": 2, "email": "pilot@flightshare.test", "name": "Paul Pilot", "licenceNumber": "PPL-12345", "licenceType": "PPL", "licenceExpiresAt": "2027-06-30T00:00:00.000Z", "licenceStatus": "verified" }]
```

### 16. `POST /api/admin/pilots/:id/licence`

- Requirement: FR1.
- Body: `{ "decision": "verified" | "refused" }`.
- `200`: `{ "id": 2, "licenceStatus": "verified" }`.
- Errors: `404 NOT_FOUND` (no pilot with this id).

## Bookings (seat requests)

A client requests seats, the pilot of the flight approves or rejects, then the client pays an approved request through Stripe Checkout (test mode, proposed option, see [status.md](status.md#decided)). Nothing is charged before approval. States:

```
pending -> approved | rejected      (pilot)
approved -> paid                    (sync route on return from Checkout, or Stripe webhook)
pending | approved | paid -> cancelled   (client, before departure; a paid request is refunded in full)
```

**Booking**

```json
{
  "id": 1,
  "flight": { "id": 1, "departureCode": "LFPN", "destinationCode": "LFMN", "departureAt": "2026-12-02T09:30:00.000Z" },
  "client": { "name": "Claire Client" },
  "seats": 2,
  "price": { "amount": 7947, "currency": "EUR" },
  "total": { "amount": 15894, "currency": "EUR" },
  "status": "pending",
  "refundStatus": "not_required",
  "createdAt": "2026-11-09T03:00:00.000Z"
}
```

`status`: `pending` | `approved` | `paid` | `rejected` | `cancelled`. `refundStatus`: `not_required` | `refunded` | `failed` (`pending` exists in the database but is not set yet). `price` is per passenger, copied from the flight when the request is made (FR15). `client` is only in the pilot routes (20 to 22).

### 17. `POST /api/flights/:id/bookings`

- Access: client. Requirements: FR5, FR15.
- Body: `{ "seats": 2 }` (whole number, 1 to 20).
- `201`: Booking with `status: "pending"`. No seat is taken until the pilot approves.
- Errors: `404 NOT_FOUND` (no such flight), `409 SEATS_UNAVAILABLE` (`Only N seats left`: more seats asked than `seatsLeft`; early refusal only, the binding check is at approval), `422 FLIGHT_NOT_BOOKABLE` (flight cancelled, completed or already departed).

### 18. `GET /api/bookings`

- Access: client. Requirement: FR5.
- `200`: the client's own requests, newest first, array of Booking (no `client` field).

### 19. `POST /api/bookings/:id/cancel`

- Access: client, own request only. Requirements: FR10, FR14.
- Input: none.
- `200`: Booking with `status: "cancelled"`. An approved or paid request frees its seats. A paid request is refunded in full first: `refundStatus: "refunded"`.
- Errors: `404 NOT_FOUND` (unknown, or another client's request), `409 WRONG_STATUS` (not `pending`, `approved` or `paid`), `422 FLIGHT_DEPARTED`, `502 REFUND_FAILED` (Stripe refused: the request stays `paid` with `refundStatus: "failed"`, call again later), `500 PAYMENT_MISSING` (paid without a payment reference; should not happen).
- Partial refunds are not built (rules open, see [ideas.md](ideas.md)); the refund is always full.

### 20. `GET /api/pilot/bookings`

- Access: pilot. Requirement: FR5.
- Query: `status` (optional): `pending`, `approved`, `paid`, `rejected` or `cancelled`. Not validated: any other value returns an empty array.
- `200`: requests on the pilot's own flights, newest first, array of Booking with `client: { name }`.

### 21. `POST /api/bookings/:id/approve`

- Access: pilot who owns the flight. Requirements: FR5, NFR4.
- Input: none.
- `200`: Booking with `status: "approved"`.
- The seats left are counted in the same transaction as the approval (SQLite write lock taken first), so a flight is never overbooked.
- Errors: `404 NOT_FOUND` (unknown, or a flight of another pilot), `409 WRONG_STATUS` (not `pending`), `409 SEATS_UNAVAILABLE` (`Only N seats left`), `422 FLIGHT_NOT_BOOKABLE` (flight cancelled, completed or departed).

### 22. `POST /api/bookings/:id/reject`

- Access: pilot who owns the flight. Requirement: FR5.
- Input: none.
- `200`: Booking with `status: "rejected"`.
- Errors: `404 NOT_FOUND`, `409 WRONG_STATUS` (not `pending`).

### 23. `POST /api/bookings/:id/payment`

- Access: client, own request only. Requirements: FR9, FR13.
- Input: none.
- `201`: `{ "url": "https://checkout.stripe.com/..." }`. The front-end redirects the browser to this URL (Stripe Checkout, test mode). The amount is the price per passenger times the seats, in the booking currency.
- Each call creates a new Checkout session and counts as one attempt (`paymentAttempts`). Stripe returns to `APP_URL/bookings?payment=success&booking=<id>` or `?payment=cancelled`.
- Errors: `404 NOT_FOUND`, `409 WRONG_STATUS` (not `approved`), `422 FLIGHT_DEPARTED`, `422 PAYMENT_ATTEMPTS_EXHAUSTED` (3 attempts already used). Missing or non-test Stripe key: `500 INTERNAL_ERROR`.

### 24. `POST /api/bookings/:id/payment/sync`

- Access: client, own request only. Requirements: FR9, FR12.
- Input: none.
- Asks Stripe directly (`checkout.sessions.retrieve` on the stored session). If the session is `paid` and belongs to this request, an `approved` request moves to `paid` and its payment intent is stored. Otherwise nothing changes.
- `200`: `{ "id": 1, "status": "paid", "refundStatus": "not_required" }`. Returns the current state, so a request still `approved` (not paid yet) or already `paid` gets `200` too.
- The My bookings page calls it when the client comes back from Checkout (`?payment=success&booking=<id>`). Works without the webhook; the webhook (route 25) stays as the backup.
- Errors: `404 NOT_FOUND` (unknown, or another client's request). A Stripe failure: `500 INTERNAL_ERROR`.

### 25. `POST /api/webhooks/stripe`

- Access: Stripe only, no login. Requirement: FR12. Not called by the front-end.
- Body: the raw JSON sent by Stripe (read before the JSON parser). The header `Stripe-Signature` is checked with `STRIPE_WEBHOOK_SECRET`.
- `200`: `{ "received": true }`. Only `checkout.session.completed` with `payment_status: "paid"` changes anything: the booking named in the session metadata moves from `approved` to `paid`. Other events, and duplicates, change nothing.
- Errors: `400 BAD_SIGNATURE` (missing or wrong signature), `500 CONFIG` (`STRIPE_WEBHOOK_SECRET` not set).
