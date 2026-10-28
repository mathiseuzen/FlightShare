# Status

Last update: Oct 28, 2026. Milestone M2 (planning) in progress. Requirements: [srs.md](../srs.md) version 0.7.

## Where we are

- Documents: SRS, project plan and README are done.
- Back-end: sign-up (client or pilot with licence), login, manual licence check by an admin, airport search and nearest airport, aircraft, flight search, price quote and flight publication are built and tested (see ✅ in [api.md](api.md)).
- Airports: looked up by ICAO code on airportdb.io (token `AIRPORTDB_API_TOKEN` in `backend/.env`) and cached in the database. The SIA has no usable API.
- Not built yet: settings, bookings, payments, cancellation, payout, refund alerts.
- Front-end: not started.
- Next milestone: M3, requirements approved by Nov 4.
- Implementation: Nov 12 to 25. Testing: Nov 18 to 25. Demo: Dec 2.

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
| Language | Docs in English. Discussion with the team in French, or English when the user asks to practise. |

## Still open

- **Refund rules:** under discussion. See [ideas.md](ideas.md).
- **Aircraft consumption check:** the pilot enters it. The control (range limits, comparison with a reference table, manual review by an admin) is still to define.
- **Admin accounts:** how they are created in the app is still to define in design.
- **Nearest airport:** only compares airports already in the database (15 from the seed plus those looked up). airportdb.io has no search by position.
- **Sample values:** NFR8 target (300 users, 300 flights) is a default, to confirm.

## Next steps

1. Walkthrough of the SRS (Anaïs and all team), before Nov 4.
2. Mockups (Antoine), before Nov 11.
3. Write the ADRs in `docs/decisions/` for the stack choices above, once the team agrees.
