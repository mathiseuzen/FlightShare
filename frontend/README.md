# FlightShare front-end

Owner: Antoine (design and front-end). Requirements: [srs.md](../srs.md), sections FR and NFR. Screens and wireframes: [docs/design/screens.md](../docs/design/screens.md) and [mockups.md](../docs/design/mockups.md). Stack: React 19, Vite, TypeScript, React Router, Leaflet, vite-plugin-pwa.

**State: first draft.** Every screen S01 to S31 exists. Routes the back-end has not built yet are simulated in the browser during development (see [Simulated routes](#simulated-routes)).

## First run

Requires Node.js 20 or newer, and the back-end running (see [backend/README.md](../backend/README.md)).

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
```

In development Vite forwards `/api` to `http://localhost:3000`, so there is no CORS setup and the session cookie works as is. Demo accounts (password `password123`) are one click away on the login page in development.

| Command | What it does |
|---------|--------------|
| `npm run dev` | Development server with hot reload |
| `npm run typecheck` | TypeScript check |
| `npm test` | Unit tests (Vitest) for money, dates, price range, distance |
| `npm run build` | Type check, then production build in `dist/` with the PWA service worker |
| `npm run preview` | Serves the production build |

Optional settings go in `frontend/.env.local` (see `.env.example`): `VITE_STRIPE_PUBLISHABLE_KEY` turns on Stripe's hosted card field on S13, `VITE_USE_MOCKS=0` turns off the simulation.

## Code map

| Path | Content |
|------|---------|
| `src/App.tsx` | Route table, grouped by role (`RequireRole` layout routes) |
| `src/api/endpoints.ts` | Every API call, with its path. Built and planned routes are marked |
| `src/api/types.ts` | Response shapes. Shapes for routes not built yet are marked "proposed" |
| `src/api/client.ts` | `fetch` wrapper, `ApiError`, expired-session signal |
| `src/api/mock.ts` | Browser-side stand-in for planned routes (development only) |
| `src/auth/` | Session context, role guard, home page per role |
| `src/components/` | Shell (top bar, bottom bar), search bar, airport field, flight card, status badges, hold timer, confirm dialog, forms, map |
| `src/pages/` | One file per screen, in `client/`, `pilot/`, `admin/` and the public ones |
| `src/lib/` | Formatting, geolocation, hooks |
| `src/styles.css` | Design tokens from mockups.md and all styles |

## What follows the design documents

- **Roles (FR6):** one shell, links by role, top bar on desktop and bottom bar under 640 px. A page of another role shows S05. The server checks the role too.
- **Accessibility (NFR6):** labelled fields, error summary that takes focus, errors in text with an icon, status badges with text and icon, 44 px touch targets, visible focus ring, hold timer announced at 5 min, 1 min and expiry only. Checked with axe (WCAG 2.1 A and AA): no violation on any screen.
- **Responsive (NFR1):** checked from 320 px with no horizontal scroll, on every screen of every role.
- **Hold (FR11, FR13):** 15 minutes countdown, 3 payment tries, "Release my seats", expiry leads to S14.
- **Price (FR4):** the pilot sees the suggestion from the quote route, the allowed range under the field, and a live error outside ±30%. A dialog asks before publishing because a flight cannot be edited.
- **Privacy (NFR7):** the device position is read once, sent for one request and never stored. A refusal is remembered for the tab so the app does not ask again.
- **Card data (NFR3):** with a Stripe key, the card goes to Stripe's hosted field only.

## Simulated routes

`docs/api.md` lists routes that do not exist yet. In development, when the server answers `404 NOT_FOUND "No such route"`, `endpoints.ts` calls `mock.ts` instead and a banner says so ("Demo data"). The data lives in `sessionStorage` and nothing reaches the server. When the back-end serves a route, its real answer is used with no change in the front-end. Set `VITE_USE_MOCKS=0` once everything is built. Production builds never simulate anything.

Simulated today: bookings and payment (`/api/bookings`, `/api/flights/:id/bookings`, `/api/bookings/:id/payment`, `/api/bookings/:id/cancel`), pilot flights and payout (`/api/pilot/flights`, `/api/flights/:id/cancel`, `/end`, `/arrival-check`), settings (`/api/me/settings`), account deletion (`/api/me`), refund alerts (`/api/admin/refund-alerts` and its retry).

In the simulated card form, `4242 4242 4242 4242` is accepted and `4000 0000 0000 0002` is declined (three declines end the hold).

## Assumptions to agree with the back-end

These are not in `docs/api.md` or `docs/api-reference.md`. Each one is the smallest thing the screens need. Shapes are in `src/api/types.ts`.

| # | Need | Assumption in the front-end |
|---|------|-----------------------------|
| 1 | S20: the pilot's own flights | `GET /api/pilot/flights` returns `Flight` plus `bookedSeats`, `bookingsCount` and `payout` (`{ status: "waiting" or "paid", amount, arrivalAt }`). Not `GET /api/flights/mine`: `:id` would catch it |
| 2 | S12, S16: booking shape | `Booking`: `id`, `flight`, `seats`, `pricePerPassenger`, `total`, `status`, `refundStatus`, `holdExpiresAt`, `cancelledBy`, `refundAmount`, `paymentAttemptsLeft`, `createdAt`. `POST /api/flights/:id/bookings` returns it |
| 3 | S13: payment | `POST /api/bookings/:id/payment` returns `{ clientSecret, attemptsLeft }`. The browser confirms with Stripe.js, then waits until `GET /api/bookings` shows `confirmed` (webhook, FR12) |
| 4 | S13: release the hold | `POST /api/bookings/:id/cancel` on a `held` booking releases the seats and the authorization, no refund |
| 5 | S17: refund amount | Not shown before cancelling (the rule is open, ideas.md). The response of the cancel route carries `refundAmount`, shown afterwards |
| 6 | S20: arrival check | Body `{ lat, lng }`, answer `{ arrived: boolean }` |
| 7 | S31: retry | `POST /api/admin/refund-alerts/:id/retry`. Alert: `{ id, bookingId, amount, failedAt, retries }` |
| 8 | S04: delete account | `DELETE /api/me` with `{ password }`. Error `HAS_ACTIVE_ITEMS` when a future booking or flight remains |

## Gaps between the design and the API

| Design | What the API gives | What the front-end does |
|--------|--------------------|--------------------------|
| S22: seats on an aircraft; "Edit" | `Aircraft` has no seat count and there is no `PUT /api/aircraft/:id` | The form asks for model, registration, cruise speed and fuel burn. No Edit button. Seats offered are limited to 9 on S23 |
| S11: arrival time on a card | `Flight` has no arrival time or cruise speed | Cards show the departure time and the distance |
| S10: "include nearby airports" | No radius search (docs/status.md) | The front-end searches the flights to the destination from any airport, reads the position of each departure airport (`GET /api/airports/:code`) and keeps those within 100 km. Limited to the 50 flights the search returns |
| S10, S11: date and passengers | `GET /api/flights` only takes `destination` and `departure` | Both are filtered in the browser |
| S30: API result, rejection reason | The route takes only `decision` | Neither is shown or sent |
| S04: currency | `PUT /api/me/settings` only | The choice is saved. Prices keep the currency of their flight: there is no exchange rate |
| PWA install | Only an SVG icon | Add 192 and 512 px PNG icons to `public/` before the demo |

## Talking to the back-end

- The back-end is in [backend/](../backend/). It runs on `http://localhost:3000`.
- The front-end calls the API with paths starting with `/api/`, for example `/api/health`.
- Each route the front-end uses must be agreed with the back-end owner first: method, path, request body, response, and error codes.
