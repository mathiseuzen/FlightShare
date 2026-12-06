# Status

Last update: 2026-12-06. Requirements: [srs.md](../srs.md) version 0.12.

## Where we are

- Documents: SRS, project plan and README are done.
- Back-end: see the table below. Route details: [api-reference.md](api-reference.md) (built routes) and [api.md](api.md) (contract, including routes to come).
- Airports: no external API. The seed loads the French airports with a 4-letter ICAO code from `backend/prisma/airports-fr.csv` (OurAirports data, 428 airports).
- Built since 2026-11-09: seat requests (client requests, pilot approves or rejects, client cancels). Payment after approval through Stripe Checkout, test mode, proposed option (see Decided). On return from Checkout the API asks Stripe directly (`payment/sync`), so the webhook is only a backup. Demo accounts, seeded flights and the demo script: [backend/README.md](../backend/README.md#demo-data). Stripe setup: [backend/README.md](../backend/README.md#payment-stripe-test-mode).
- Not built yet: settings, pilot flight cancellation, refunds on pilot cancellation, payout, refund alerts.
- Front-end: version 2 is in `frontend/` (React, Vite, TypeScript, PWA). It uses only the routes the back-end serves ([api-reference.md](api-reference.md)). Screens waiting for a route are listed in [frontend/README.md](../frontend/README.md#screens-waiting-for-a-route). Blue design of `frontend/src/styles.css`, with navigation, pill buttons and the new font redone on 2026-11-09 ([frontend/README.md](../frontend/README.md#layout-and-components)). Landing page (S01) redesigned the same day, page scrollbar hidden ([screens.md](design/screens.md)). The complete first draft, with every screen S01 to S31, is on branch `feature/frontend-antoine`, not merged yet. Double-click `start.bat` at the repo root: it starts the back-end and the front-end (`npm install` first in each folder if needed), each in a separate window, and opens http://localhost:5173.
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
| Flight display: seats left | FR7 | done | yes | `seatsLeft` = seats minus approved and paid seats. Pending requests take no seat. |
| Price quote | FR4 | done | yes | Distance, fuel cost split by seats + 1, range ±30%. Fuel price fixed by hand. |
| Flight publication | FR2, FR4 | done | yes | Future date, price inside the range, no edit route. |
| Seat request and approval | FR5, FR15 | done | yes | Client requests seats (`pending`), pilot approves or rejects, seats checked in the approval transaction. Price fixed at request. |
| Client cancellation | FR10 | done | yes | Own `pending`, `approved` or `paid` request, before departure. A `paid` request is refunded in full (see Refunds). |
| Seat hold (15 minutes) | FR11 | postponed | no | Dropped with payment, 2026-11-09. Code and `holdExpiresAt` column removed. Not needed under the payment-after-approval proposal. |
| Payment and retries | FR9, FR13 | done (test mode) | yes | `POST /api/bookings/:id/payment` on an `approved` request returns the Stripe Checkout URL. Each Checkout session is an attempt; 3 max. Test keys only (`sk_test_`). Not yet tried by the team with `stripe listen`. |
| Payment check on return | FR9, FR12 | done (test mode) | yes | `POST /api/bookings/:id/payment/sync` asks Stripe whether the session is paid and moves an `approved` request to `paid`. Works without the webhook. Unchanged if not paid. |
| Stripe webhook, confirmation | FR12 | done (test mode) | yes | `POST /api/webhooks/stripe`, signature checked. A paid `checkout.session.completed` moves `approved` to `paid`; a duplicate changes nothing. Backup for the payment check above. Event IDs are not stored (FR12 asks for it). |
| Refunds | FR14 | partial | yes | Cancelling a `paid` request refunds it in full: `refundStatus` `refunded`. If Stripe refuses, `failed`, the request stays `paid`, `502 REFUND_FAILED`. Missing: partial refunds (rules open, [ideas.md](ideas.md)), `pending` status, idempotency key, admin alert (S31). |
| Pilot cancellation | FR16 | todo | no | |
| Payout, arrival check, end of flight | FR17 | todo | no | |
| Currency setting | none | todo | no | |
| Refund alerts for admins | FR14 | todo | no | |
| Concurrency test (20 approvals, 5 seats) | NFR4 | done | yes | 20 simultaneous approvals of 1-seat requests on a 5-seat flight: exactly 5 approved. Needs a single SQLite connection (`src/db.ts`). |
| Account deletion | NFR7 | todo | no | |

Not covered by an automated test yet: aircraft routes, `GET /api/airports/:code`, `GET /api/flights/:id`, `GET /api/health`. 47 back-end tests and 7 front-end tests (`frontend/src/lib/format.test.ts`) pass (run of 2026-12-06). Payment tests use a faked Stripe: no network.

## Decided

| Topic | Decision |
|-------|----------|
| Type of app | Responsive web app, installable as PWA. No native app (Flutter rejected: it would change the scope). |
| Front-end | React, Vite, TypeScript, React Router, vite-plugin-pwa |
| Back-end | Node.js, Express, TypeScript |
| Database | SQLite through Prisma. Runs locally with no install. Seat approvals use transactions (NFR4). |
| Maps | Leaflet with OpenStreetMap (no API key) |
| Payments | Stripe Checkout in test mode, built 2026-11-09 for the payment-after-approval option (proposed, see below). Test keys only. On return from Checkout the API checks the payment with Stripe itself; the webhook is the backup (2026-11-09). |
| Payment after approval (proposed) | Proposed 2026-11-09, **to confirm with the team**. Option A: the client pays an approved request, after the pilot approves. No seat hold. Why: a refused request is never charged, and the hold timer is not needed. Statuses `pending`, `approved`, `paid`, `rejected`, `cancelled`; seats count `approved` and `paid`. Cancelling a paid request refunds it in full (partial rules open, [ideas.md](ideas.md)). |
| Tests | Vitest 3 and Supertest (back-end), Playwright (end to end), axe (accessibility, NFR6) |
| Responsive | 100% responsive, from 320 px phones to desktops (NFR1). Front-end responsibility. |
| Price formula | Fuel cost split by seats + 1: the pilot pays their own share. To confirm with the team. |
| Login | Email and password, hashed with scrypt (Node `crypto`, random salt, `backend/src/password.ts`), session cookie. The docs said bcrypt until 2026-12-06; the team to confirm, see Still open. |
| Hosting | None. The app runs locally for the course. |
| Legal | Accepted: the app is a course project and is not in production. |
| Price margin | Pilot can move the suggested price by ±30% (FR4) |
| Scope: seat requests first | Decided 2026-11-09. Teacher brief (Team 6, 2026-11-09): focus on flight discovery and request approval; payment and complex scheduling can wait. A client requests seats, the pilot approves or rejects, the client can cancel. States `pending`, `approved`, `rejected`, `cancelled`. Only approved seats count; the seat check runs in the approval transaction. The 15-minute hold (FR11) and payment (FR9, FR12, FR13, FR14) were postponed on this date; payment was built again on 2026-11-09, see "Payment after approval" below. |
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
| Team and course | Decided 2026-12-06. Team 6: Mathis, Fleur, Anaïs, Antoine. Course Software Engineering for Robotics (SwE4R), Prof. Essaid Meryam. Presentation Monday 2026-12-07 (second session, Teams 5 to 8), deadline 2026-12-14. Source: the Final Project Submission Guidelines HTML at the repo root (untracked). Why: the guidelines fix the dates and file names. |
| Course report and slides | Decided 2026-12-06. The `report-writer` agent (`.claude/agents/report-writer.md`, model sonnet) writes the report in LaTeX ([`report/report.tex`](../report/report.tex)), compiles it with latexmk (MiKTeX) to `report/Team06_FinalProject_Report.pdf` (16 pages, 12 of body). Slides: `report/slides.pptx` and `report/Team06_FinalProject_Presentation.pdf` (10 slides, FlightShare look, icons, fade transitions, built by the scripts in `report/build/`). Oral script (about 9 min, 10 min limit): PDFs `report/oral-script.pdf` (all four parts) and `report/oral-script-<Name>.pdf` (Mathis, Fleur, Anaïs, Antoine), sources in `report/oral/` (text in `gen.py`). Notes and Q&A: [`report/oral-script.md`](../report/oral-script.md). Folder: [report/](../report/). Only `report/` is touched. Why: keeps the report and slides out of the code and docs, and rebuildable on request. |
| Demo data | Decided 2026-12-06. One pilot only in the demo database: `pilot@flightshare.test` (Paul, Robin DR400). All flights, simulated ones included, belong to this pilot. Why: the demo must show search results from a single pilot, so `db:spread` and `spread-simulation.ts` were removed. Search coverage: `npm run db:simulate -- wide` adds 3 free flights on every pair of 36 major French airports (see [backend/README.md](../backend/README.md#scripts)). Why: a client must find flights to almost any destination, with all seats free. |
| Language | Docs in English. Discussion with the team in French, or English when the user asks to practise. |

## Still open

- **Payment after approval:** proposed (option A, see Decided), not confirmed by the team. Until it is, SRS FR9, FR12 and FR13 still describe the hold flow.
- **Refund rules:** under discussion. See [ideas.md](ideas.md). Refunds on pilot cancellation (FR16) are not built.
- **Refund behaviour vs SRS FR14:** the code keeps a request `paid` when a refund fails (FR14 says `cancelled`), sends no idempotency key, and never sets `pending`. Admin alert not built. To align or to change the SRS.
- **Webhook events (FR12):** event IDs are not stored, so duplicates are only ignored by the status check. The team has not yet run `stripe listen` against a real test payment.
- **Aircraft consumption check:** the pilot enters it. The control (range limits, comparison with a reference table, manual review by an admin) is still to define.
- **Admin accounts:** how they are created in the app is still to define in design.
- **Airport data:** the CSV is a snapshot of OurAirports (heliports, seaplane bases, closed fields and airports without a 4-letter ICAO code are left out). It is refreshed by hand, see `backend/README.md`.
- **Pill buttons:** the redesign uses pill-shaped buttons, which departs from the earlier rule of keeping the radius (12 px cards, 8 px fields). To confirm with Antoine.
- **Logo:** still the provisional `frontend/public/icon.svg` mark. The real logo is not drawn, so `LogoMark` is a placeholder.
- **Visual check:** the redesign, landing page included, is not yet checked in a real browser at 320 px and on desktop.
- **Hidden page scrollbar (2026-11-09):** the scrollbar of html and body is hidden, scrolling still works. No reason is recorded and it is not checked for accessibility (NFR6). To confirm with Antoine.
- **Design docs behind the redesign (Antoine):** `mockups.md` design tokens do not list `--border-strong`, `--danger-dark`, `--radius-pill` or the layout sizes; its Components table does not list `BackButton` or `LogoMark`; its responsive table and "Bottom bar" rule say 640 px, the code uses 768 px.
- **Course submission (deadline 2026-12-14):** done in `submission/`, three files named as the guidelines say: `Team06_FinalProject_Report.pdf`, `Team06_FinalProject_Presentation.pdf`, `Team06_FinalProject_Code.zip` (folder `Team06_FinalProject_Code/`). The code zip now also contains a Windows `start.bat` (first run: `npm ci`, prisma generate, migrate, seed, `db:simulate wide`, then the servers and the browser). Both zips were checked from a clean unzip: 47/47 back-end and 7/7 front-end tests, health and flights OK. Not tested: Stripe payment, a real double-click on `start.bat`. `.env` must be copied to `src/backend/.env`. Extra bundle at the repo root: `Team06_FinalProject_All.zip` (the three official files, slides, oral PDFs, report sources, agents, status/api/srs docs, README, `start.bat`). The repo has no root `.gitignore`, so this zip is not ignored and shows as untracked; it is not committed. `report/build/icons` and `report/build/png` are gitignored (generated by the slide scripts). Why: the course needs exactly these file names.
- **Password hash:** SRS NFR3 names no algorithm, the docs said bcrypt, the code uses scrypt. The team to confirm; then align the docs (the report already says scrypt).
- **UML (`docs/uml/`):** outdated against the code, listed in [uml/README.md](uml/README.md). Not redrawn. The redrawn versions are in `report/report.tex`.
- **Sample values:** NFR8 target (300 users, 300 flights) is a default, to confirm.

## Next steps

1. Walkthrough of the SRS (Anaïs and all team), before Nov 4.
2. Mockups (Antoine), before Nov 11.
3. Write the ADRs in `docs/decisions/` for the stack choices above, once the team agrees.
