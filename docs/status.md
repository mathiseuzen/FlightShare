# Status

Last update: Nov 4, 2026. Milestone M2 (planning) in progress. Requirements: [srs.md](../srs.md) version 0.7.

## Where we are

- Documents: SRS, project plan and README are done.
- Back-end: see the table below. Route details: [api-reference.md](api-reference.md) (built routes) and [api.md](api.md) (contract, including routes to come).
- Airports: looked up by ICAO code on airportdb.io (token `AIRPORTDB_API_TOKEN` in `backend/.env`) and cached in the database. The SIA has no usable API.
- Not built yet: settings, payments, cancellation, payout, refund alerts.
- Airports: no external API. The seed loads the French airports with a 4-letter ICAO code from `backend/prisma/airports-fr.csv` (OurAirports data, 428 airports).
- Not built yet: settings, bookings, payments, cancellation, payout, refund alerts.
- Front-end: version 2 is in `frontend/` (React, Vite, TypeScript, PWA). It uses only the 16 routes the back-end serves ([api-reference.md](api-reference.md)). Screens waiting for a route are listed in [frontend/README.md](../frontend/README.md#screens-waiting-for-a-route). Blue design of `frontend/src/styles.css`. The complete first draft, with every screen S01 to S31, is on branch `feature/frontend-antoine`, not merged yet. Double-click `start.bat` at the repo root: it starts the back-end and the front-end (`npm install` first in each folder if needed), each in a separate window, and opens http://localhost:5173.
- Next milestone: M3, requirements approved by Nov 4.
- Implementation: Nov 12 to 25. Testing: Nov 18 to 25. Demo: Dec 2.

## Back-end progress by feature

State: **done**, **partial**, **todo**. "Test" means an automated test exists in `backend/test/`. Update this table in the same pull request as the code.

| Feature | Req | State | Test | What exists / what is missing |
|---------|-----|-------|------|-------------------------------|
| Sign-up (client, pilot) | FR1 | done | yes | Email, password (8+ characters), role. A pilot gives licence number, type and expiry. Admin role refused. |
| Login, logout, current user | FR1, FR6 | done | yes | Session cookie `sid`, kept in memory (lost when the server restarts). |
| Role control on every route | FR6 | done | yes | `401` not logged in, `403` wrong role. |
| Licence check | FR1 | done (manual) | yes | An admin lists pilots and marks the licence verified or refused. A pilot cannot publish until verified. The French public API is not used. |
| Aircraft | FR2 | done | no | A pilot adds and lists their aircraft (speed, consumption). Consumption is not checked yet (open point). |
| Airport lookup | FR8 | done | yes | Search by code, name or city, ignoring case and accents, word-start matching, in the database loaded from the CSV. |
| Nearest airport | FR3 | done | yes | From latitude and longitude, among all airports of the CSV. Position not stored. |
| Flight search | FR3, FR7 | partial | yes | By destination, optional departure. Missing: "include nearby airports" option (radius). |
| Flight display: seats left | FR7 | done | yes | `seatsLeft` = seats minus held and confirmed seats. |
| Price quote | FR4 | done | yes | Distance, fuel cost split by seats + 1, range ±30%. Fuel price fixed by hand. |
| Flight publication | FR2, FR4 | done | yes | Future date, price inside the range, no edit route. |
| Booking and seat hold | FR5, FR11, FR15 | done | yes | A client holds seats for 15 minutes in one transaction. Price fixed at booking. Expired holds free their seats. No payment yet, so no way to reach `confirmed`. |
| Payment and retries | FR9, FR13 | todo | no | |
| Stripe webhook, confirmation | FR12 | todo | no | |
| Client cancellation, refunds | FR10, FR14 | todo | no | Refund rules still open ([ideas.md](ideas.md)). |
| Pilot cancellation | FR16 | todo | no | |
| Payout, arrival check, end of flight | FR17 | todo | no | |
| Currency setting | none | todo | no | |
| Refund alerts for admins | FR14 | todo | no | |
| Concurrency test (20 requests, 5 seats) | NFR4 | done | yes | On the seat hold. Needs a single SQLite connection (`src/db.ts`). |
| Account deletion | NFR7 | todo | no | |

Not covered by an automated test yet: aircraft routes, `GET /api/airports/:code`, `GET /api/health`.
Not covered by an automated test yet: aircraft routes, `GET /api/flights/:id`, `GET /api/health`.

## Decided

| Topic | Decision |
|-------|----------|
| Type of app | Responsive web app, installable as PWA. No native app (Flutter rejected: it would change the scope). |
| Front-end | React, Vite, TypeScript, React Router, vite-plugin-pwa |
| Back-end | Node.js, Express, TypeScript |
| Database | SQLite through Prisma. Runs locally with no install. Seat holds use transactions (FR11, NFR4). |
| Maps | Leaflet with OpenStreetMap (no API key) |
| Payments | Stripe in test mode: authorization at hold, capture at confirmation |
| Tests | Vitest 3 and Supertest (back-end), Playwright (end to end), axe (accessibility, NFR6) |
| Responsive | 100% responsive, from 320 px phones to desktops (NFR1). Front-end responsibility. |
| Price formula | Fuel cost split by seats + 1: the pilot pays their own share. To confirm with the team. |
| Login | Email and password, hashed with bcrypt, session cookie |
| Hosting | None. The app runs locally for the course. |
| Legal | Accepted: the app is a course project and is not in production. |
| Price margin | Pilot can move the suggested price by ±30% (FR4) |
| Hold | 15 minutes (FR11) |
| Commission | None (FR5) |
| Currency | Chosen by the user in the settings. Default EUR. |
| Aircraft | List entered by the pilot, with fuel consumption. Checked later. |
| Departure time | Entered by the pilot when publishing the flight (FR2). Needed for the "end of flight" button. |
| Flight changes | The pilot cannot change a published flight (FR2) |
| Airport | From device location, or typed by hand without permission (FR3) |
| Payout | Simulated in test mode. Triggered by arrival location, or by an "end of flight" button enabled after departure time (FR17) |
| Booking | A client can book several seats |
| Admins | Team accounts, used to check licences by hand and receive refund alerts |
| Licence check | Manual by an admin for the demo |
| Visual direction | Blue style of the last front-end, tokens in [mockups.md](design/mockups.md#design-tokens), inspired by SNCF and BlaBlaCar. Logo decided (paper plane mark, one colour, "FlightShare" wordmark), not drawn yet. Existing screens change only when Antoine asks, one at a time. Decided 2026-11-04 (Antoine, with the `ui-designer` agent, `.claude/agents/ui-designer.md`). Replaces the 2026-11-02 Uber-like direction. |
| Language | Docs in English. Discussion with the team in French, or English when the user asks to practise. |

## Still open

- **Refund rules:** under discussion. See [ideas.md](ideas.md).
- **Aircraft consumption check:** the pilot enters it. The control (range limits, comparison with a reference table, manual review by an admin) is still to define.
- **Admin accounts:** how they are created in the app is still to define in design.
- **Airport data:** the CSV is a snapshot of OurAirports (heliports, seaplane bases, closed fields and airports without a 4-letter ICAO code are left out). It is refreshed by hand, see `backend/README.md`.
- **Sample values:** NFR8 target (300 users, 300 flights) is a default, to confirm.

## Next steps

1. Walkthrough of the SRS (Anaïs and all team), before Nov 4.
2. Mockups (Antoine), before Nov 11.
3. Write the ADRs in `docs/decisions/` for the stack choices above, once the team agrees.
