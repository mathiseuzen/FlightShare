# Status

Last update: 2026-11-09. Requirements: [srs.md](../srs.md) version 0.11.

## Where we are

- Documents: SRS, project plan and README are done.
- Back-end: see the table below. Route details: [api-reference.md](api-reference.md) (built routes) and [api.md](api.md) (contract, including routes to come).
- Airports: no external API. The seed loads the French airports with a 4-letter ICAO code from `backend/prisma/airports-fr.csv` (OurAirports data, 428 airports).
- Built since 2026-11-09: seat requests (client requests, pilot approves or rejects, client cancels). Demo accounts, seeded flights and the demo script: [backend/README.md](../backend/README.md#demo-data).
- Not built yet: settings, payments (postponed), pilot flight cancellation, payout, refund alerts.
- Front-end: version 2 is in `frontend/` (React, Vite, TypeScript, PWA). It uses only the routes the back-end serves ([api-reference.md](api-reference.md)). Screens waiting for a route are listed in [frontend/README.md](../frontend/README.md#screens-waiting-for-a-route). Blue design of `frontend/src/styles.css`, with navigation, pill buttons and the new font redone on 2026-11-09 ([frontend/README.md](../frontend/README.md#layout-and-components)). The complete first draft, with every screen S01 to S31, is on branch `feature/frontend-antoine`, not merged yet. Double-click `start.bat` at the repo root: it starts the back-end and the front-end (`npm install` first in each folder if needed), each in a separate window, and opens http://localhost:5173.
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
| Flight display: seats left | FR7 | done | yes | `seatsLeft` = seats minus approved seats. Pending requests take no seat. |
| Price quote | FR4 | done | yes | Distance, fuel cost split by seats + 1, range ±30%. Fuel price fixed by hand. |
| Flight publication | FR2, FR4 | done | yes | Future date, price inside the range, no edit route. |
| Seat request and approval | FR5, FR15 | done | yes | Client requests seats (`pending`), pilot approves or rejects, seats checked in the approval transaction. Price fixed at request. |
| Client cancellation | FR10 | done | yes | Own `pending` or `approved` request, before departure. No refund: nothing is charged. |
| Seat hold (15 minutes) | FR11 | postponed | no | Dropped with payment, 2026-11-09. Code and `holdExpiresAt` column removed. |
| Payment and retries | FR9, FR13 | postponed | no | |
| Stripe webhook, confirmation | FR12 | postponed | no | |
| Refunds | FR14 | postponed | no | Needs payment. Refund rules still open ([ideas.md](ideas.md)). `refundStatus` stays in the database, not returned by the API. |
| Pilot cancellation | FR16 | todo | no | |
| Payout, arrival check, end of flight | FR17 | todo | no | |
| Currency setting | none | todo | no | |
| Refund alerts for admins | FR14 | todo | no | |
| Concurrency test (20 approvals, 5 seats) | NFR4 | done | yes | 20 simultaneous approvals of 1-seat requests on a 5-seat flight: exactly 5 approved. Needs a single SQLite connection (`src/db.ts`). |
| Account deletion | NFR7 | todo | no | |

Not covered by an automated test yet: aircraft routes, `GET /api/airports/:code`, `GET /api/flights/:id`, `GET /api/health`. 34 back-end tests pass (2026-11-09).

## Decided

| Topic | Decision |
|-------|----------|
| Type of app | Responsive web app, installable as PWA. No native app (Flutter rejected: it would change the scope). |
| Front-end | React, Vite, TypeScript, React Router, vite-plugin-pwa |
| Back-end | Node.js, Express, TypeScript |
| Database | SQLite through Prisma. Runs locally with no install. Seat approvals use transactions (NFR4). |
| Maps | Leaflet with OpenStreetMap (no API key) |
| Payments | Postponed (2026-11-09). When built: Stripe in test mode. |
| Tests | Vitest 3 and Supertest (back-end), Playwright (end to end), axe (accessibility, NFR6) |
| Responsive | 100% responsive, from 320 px phones to desktops (NFR1). Front-end responsibility. |
| Price formula | Fuel cost split by seats + 1: the pilot pays their own share. To confirm with the team. |
| Login | Email and password, hashed with bcrypt, session cookie |
| Hosting | None. The app runs locally for the course. |
| Legal | Accepted: the app is a course project and is not in production. |
| Price margin | Pilot can move the suggested price by ±30% (FR4) |
| Scope: seat requests first | Decided 2026-11-09. Teacher brief (Team 6, 2026-11-09): focus on flight discovery and request approval; payment and complex scheduling can wait. A client requests seats, the pilot approves or rejects, the client can cancel. States `pending`, `approved`, `rejected`, `cancelled`. Only approved seats count; the seat check runs in the approval transaction. The 15-minute hold (FR11) and payment (FR9, FR12, FR13, FR14) are postponed. |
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
| Navigation and buttons | Decided 2026-11-09. Desktop: sticky header with one link per section of the role, pilot's pending counter, Publish button, account menu. Phone: compact top bar with a real back button on sub pages, bottom tab bar when the role has 2 or more sections. Buttons are pill-shaped. Why: a phone needs a real back button on sub pages, and the section links stay visible. Routes and roles unchanged. |
| Font | Decided 2026-11-09. Plus Jakarta Sans, self-hosted (`@fontsource-variable`), so the app looks the same offline. Latin subsets precached. Why: no request to an external font server at run time, and the look holds offline. |
| Language | Docs in English. Discussion with the team in French, or English when the user asks to practise. |

## Still open

- **Payment after approval:** when payment comes back, whether the client pays after the pilot approves, and whether a hold (FR11) is still needed. Not decided.
- **Refund rules:** under discussion. See [ideas.md](ideas.md).
- **Aircraft consumption check:** the pilot enters it. The control (range limits, comparison with a reference table, manual review by an admin) is still to define.
- **Admin accounts:** how they are created in the app is still to define in design.
- **Airport data:** the CSV is a snapshot of OurAirports (heliports, seaplane bases, closed fields and airports without a 4-letter ICAO code are left out). It is refreshed by hand, see `backend/README.md`.
- **Pill buttons:** the redesign uses pill-shaped buttons, which departs from the earlier rule of keeping the radius (12 px cards, 8 px fields). To confirm with Antoine.
- **Logo:** still the provisional `frontend/public/icon.svg` mark. The real logo is not drawn, so `LogoMark` is a placeholder.
- **Visual check:** the redesign is not yet checked in a real browser at 320 px and on desktop.
- **Design docs behind the redesign (Antoine):** `mockups.md` design tokens do not list `--border-strong`, `--danger-dark`, `--radius-pill` or the layout sizes; its Components table does not list `BackButton` or `LogoMark`; its responsive table and "Bottom bar" rule say 640 px, the code uses 768 px.
- **Sample values:** NFR8 target (300 users, 300 flights) is a default, to confirm.

## Next steps

1. Walkthrough of the SRS (Anaïs and all team), before Nov 4.
2. Mockups (Antoine), before Nov 11.
3. Write the ADRs in `docs/decisions/` for the stack choices above, once the team agrees.
