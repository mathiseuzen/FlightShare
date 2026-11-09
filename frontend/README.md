# FlightShare front-end

Owner: Antoine (design and front-end). Requirements: [srs.md](../srs.md), sections FR and NFR. Screens and wireframes: [docs/design/screens.md](../docs/design/screens.md) and [mockups.md](../docs/design/mockups.md). Stack: React 19, Vite, TypeScript, React Router, Leaflet, vite-plugin-pwa, Plus Jakarta Sans (`@fontsource-variable`).

**State: version 2.** The front-end uses **only the routes the back-end serves today** ([docs/api-reference.md](../docs/api-reference.md), 22 routes). There is no simulation and no screen for a route that does not exist. When the back-end builds a route, the screen is added back (see [Screens waiting for a route](#screens-waiting-for-a-route)).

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

## Screens built

| Role | Screens | Routes used |
|------|---------|-------------|
| Visitor | S01 landing, S02 sign up, S03 log in, S05 not available | `auth/signup`, `auth/login`, `auth/logout`, `auth/me` |
| Client | S10 home and search, S11 results, S12 flight detail with "Request seats" card, S13 payment (Pay on an approved request, Stripe Checkout page), S16 my bookings (`/bookings`, cancel with a confirm dialog, back from Checkout confirms the payment) | `airports`, `airports/nearest`, `airports/:code`, `flights`, `flights/:id`, `flights/:id/bookings`, `bookings`, `bookings/:id/cancel`, `bookings/:id/payment`, `bookings/:id/payment/sync` |
| Pilot | S20 home (licence banner) with S21 my aircraft, S22 add aircraft, S23 publish a flight, S26 seat requests (`/pilot/requests`, tabs by status, Approve and Reject) | `aircraft`, `flights/quote`, `flights`, `pilot/bookings`, `bookings/:id/approve`, `bookings/:id/reject` |
| Admin | S30 licence checks | `admin/pilots`, `admin/pilots/:id/licence` |

A pilot can open the detail of a flight (S12), which is where the app goes after publishing.

## Screens waiting for a route

These screens of [screens.md](../docs/design/screens.md) are not in the app because the back-end has no route for them yet. Routes are proposed in [docs/api.md](../docs/api.md).

| Screens | Missing route (docs/api.md) |
|---------|------------------------------|
| S14 hold expired, S15 booking confirmed (postponed with the hold, 2026-11-09) | None: no hold under payment after approval. The outcome shows in S16 My bookings |
| S20 list of the pilot's flights, S24 cancel flight, S25 payout | A route listing the pilot's own flights (not in api.md yet), `POST /api/flights/:id/cancel`, `/end`, `/arrival-check` |
| S04 settings (currency, delete account) | `PUT /api/me/settings`, account deletion (not in api.md yet) |
| S31 refund alerts | `GET /api/admin/refund-alerts` |

## Layout and components

Navigation links come from `src/lib/nav.ts`, rendered by `src/components/Shell.tsx`. Changed on 2026-11-09 (commit `5c891e7`).

| Width | Top | Bottom |
|-------|-----|--------|
| 768 px and up | 64 px sticky header: logo, one link per section of the role, pending-requests counter (pilot), Publish button (pilot, locked with an explanation until the licence is verified), account menu | None |
| Under 768 px | 56 px top bar: back button and title on sub pages | Tab bar with icons, only when the role has 2 or more sections (not admin). For a pilot it includes Publish |

- **Back:** `BackButton` (desktop, `ui.tsx`) and the phone back button both use `useBack` in `nav.ts`: the app history when there is some, else the parent page from `subPageFor`. `homeFor` is unchanged.
- **Font:** Plus Jakarta Sans, self-hosted through `@fontsource-variable/plus-jakarta-sans`, the only new dependency. Latin subsets are precached by Workbox, so the app looks the same offline.
- **Buttons** (`styles.css`): pill shape, variants `btn-primary`, `btn-secondary`, `btn-ghost`, `btn-danger`, `btn-ghost-danger`, `btn-icon` (also `btn-dark` and `btn-link` in code), sizes `btn-sm` and `btn-lg`, all states (hover, active, focus, disabled, busy). Touch targets at least 44 px.
- **Components** (`ui.tsx`): new `BackButton` and `LogoMark` (placeholder mark, see [status.md](../docs/status.md#still-open)). `PageHeader` and `EmptyState` changed. `BackLink` removed.
- **Tokens** (`styles.css`, `:root`): `--border-strong` #7D8AA6 for field borders (3.5:1), `--danger-dark`, `--radius-pill`, `--header-h` 64 px, `--topbar-h` 56 px, `--content-max` 1120 px, `--shadow-sm`, `--shadow-md`, `--ease`. `--font` changed. Palette unchanged.

## Code map

| Path | Content |
|------|---------|
| `src/App.tsx` | Route table, grouped by role (`RequireRole` layout routes) |
| `src/api/endpoints.ts` | Every API call, with its path |
| `src/api/types.ts` | Response shapes, from docs/api-reference.md |
| `src/api/client.ts` | `fetch` wrapper, `ApiError`, expired-session signal |
| `src/auth/` | Session context, role guard, home page per role |
| `src/components/` | Shell (top bar, bottom tab bar), search bar, airport field, flight card, status badges, confirm dialog, forms, map, `ui.tsx` (icons, messages, states, `PageHeader`, `BackButton`, `LogoMark`) |
| `src/lib/nav.ts` | Sections by role, sub pages, back navigation |
| `src/pages/` | One file per screen, in `client/`, `pilot/`, `admin/` and the public ones |
| `src/lib/` | Formatting, geolocation, hooks |
| `src/styles.css` | Design tokens from mockups.md and all styles |

## What follows the design documents

- **Roles (FR6):** one shell, links by role, top bar on desktop and bottom tab bar under 768 px (see [Layout and components](#layout-and-components)). A page of another role shows S05. The server checks the role too.
- **Accessibility (NFR6):** labelled fields, error summary that takes focus, errors in text with an icon, status badges with text and icon, 44 px touch targets, visible focus ring.
- **Responsive (NFR1):** from 320 px with no horizontal scroll.
- **Price (FR4):** the pilot sees the suggestion from the quote route, the allowed range under the field, and a live error outside ±30%. A dialog asks before publishing because a flight cannot be edited.
- **Privacy (NFR7):** the device position is read once, sent for one request and never stored. A refusal is remembered for the tab so the app does not ask again.

## Gaps between the design and the API

| Design | What the API gives | What the front-end does |
|--------|--------------------|--------------------------|
| S22: seats on an aircraft; "Edit" | `Aircraft` has no seat count and there is no `PUT /api/aircraft/:id` | The form asks for model, registration, cruise speed and fuel burn. No Edit button. Seats offered are limited to 9 on S23 |
| S11: arrival time on a card | `Flight` has no arrival time or cruise speed | Cards show the departure time and the distance |
| S10: "include nearby airports" | No radius search (docs/status.md) | The front-end searches the flights to the destination from any airport, reads the position of each departure airport (`GET /api/airports/:code`) and keeps those within 100 km. Limited to the 50 flights the search returns |
| S10, S11: date and passengers | `GET /api/flights` only takes `destination` and `departure` | Both are filtered in the browser |
| S12: seats left | `seatsLeft` counts approved requests only | Shown as is. The passenger select offers 1 to `seatsLeft` |
| S16, S17: refund status and amount | No refund (nothing is charged); `refundStatus` not returned | Not shown. S17 is a confirm dialog on S16 |
| S30: API result, rejection reason | The route takes only `decision` | Neither is shown or sent |
| PWA install | Only an SVG icon | Add 192 and 512 px PNG icons to `public/` before the demo |

## Talking to the back-end

- The back-end is in [backend/](../backend/). It runs on `http://localhost:3000`.
- The front-end calls the API with paths starting with `/api/`, for example `/api/health`.
- Each route the front-end uses must be agreed with the back-end owner first: method, path, request body, response, and error codes.
