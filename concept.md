# FlightShare

## Overview

FlightShare is a responsive web app, installable on phones as a PWA, for **sharing private flights**, similar to BlaBlaCar but for private aviation in France.

A client enters a destination and joins a private flight that a licensed pilot has already offered. Passengers split the cost, so each one pays less than they would alone.

## Goals

- Let several passengers share the cost of a private flight.
- Make private flights cheaper for individual travellers.
- Keep prices fair by calculating them from objective costs, not set arbitrarily.

## Scope

### In scope (first working version, December 2, 2026)

- Client sign-up and login, with the client role.
- Pilot sign-up and login, with the pilot role and a licence field.
- Client destination search, with the departure airport found from the device location.
- Airport list for France, loaded from an open dataset.
- Country is France for the first version. The data model stores the country on each airport and the currency on each flight, so other countries can be added later without a rewrite.
- Pilots publish flights (route, date, aircraft, seats).
- Price calculated by the platform from distance, fuel price and aircraft consumption.
- Client books seats for a number of passengers.
- Payment in Stripe test mode, with the pilot payout and commission.
- Responsive web layout, installable as a PWA.
- Automated tests for the main booking and payment flow.

### Out of scope (not planned for the first version)

- Publishing a native app on the App Store or Google Play.
- Native mobile features beyond what a PWA offers.
- Automatic verification of pilot licences against an official registry (licences are checked manually, or accepted as declared).
- Real money payments in production (test mode only).
- Chat between passengers and pilots.
- Real-time flight tracking.
- Insurance handling.
- Countries other than France (considered for later versions, including Asia or worldwide).
- Cargo, helicopter or commercial airline flights.
- Advanced refunds and dispute handling (basic cancellation only).

Out-of-scope items can be reviewed after the first version is delivered.

## Actors

### Client (passenger)

1. Signs up for an account.
2. Enters a destination.
3. The app uses the device's location to set the departure point and finds the nearest airport.
4. The app lists available flights to that destination (airports are retrieved from an API that lists all airports in the country).
5. The client selects a flight and the number of passengers.
6. The client pays their share.

### Pilot

1. Signs up for an account and provides a pilot licence.
2. The licence is checked and the pilot is accepted as valid automatically.
3. Proposes a flight (route, date, aircraft, available seats).
4. The price is calculated by the platform (see below). The pilot cannot set an arbitrary price.
5. Receives the payment for the flight, minus the platform commission.

## Pricing

The price of a flight is calculated from its real costs, so it cannot be abusive:

- Distance of the route.
- Current fuel price.
- Fuel consumption of the aircraft.
- Other operating costs (to be defined: airport fees, insurance, etc.).
- Divided by the number of passengers.

The commission is small. Still to confirm: whether it is taken by the platform or the pilot, and its exact percentage.

## Platform Decision

FlightShare is built as a **responsive web app (PWA)**: one website that works on desktop and phone, and can be installed on a phone home screen. There is no separate store app for now. Reasons:

- One codebase for web and mobile, which fits a student team and the December 2, 2026 deadline.
- No app store review or publication needed.
- Geolocation works in the browser, with the user's permission.
- A native app can be added later, reusing the same back-end API (e.g. with Expo).

Limits to keep in mind: push notifications on iPhone only work for installed web apps (iOS 16.4 and later), and some native features are less smooth than in a store app.

## Tech Stack

| Part | Choice | Notes |
|------|--------|-------|
| Front-end | React + Vite | Responsive layout, PWA plugin for installability |
| Back-end | Node.js + Express | Same language as the front-end (Python + FastAPI is an alternative) |
| Database | PostgreSQL (SQLite for early tests) | Users, flights, bookings, payments |
| Authentication | Supabase Auth (or Auth0) | Client and pilot roles |
| Maps and location | Browser Geolocation API + Leaflet with OpenStreetMap | Free, no blocking API key |
| Airport data | Open dataset (e.g. OurAirports), loaded into the database | Flights are posted by pilots, so no flight-search API is needed |
| Payments | Stripe, with Stripe Connect to pay pilots | Test mode during development |
| Hosting | Vercel (front-end), Render (back-end) | Simple deployment |
| Testing | Vitest (unit), Playwright (end-to-end) | Covers the search → book → pay flow |
| Version control | Git and GitHub, pull requests into `main` | See Version Control |

> **Validated by the team:** React (front-end) and Node.js (back-end). The other choices are still proposals to validate. Items marked "e.g." are examples, not final decisions.

## Milestones

| Milestone | Deadline | Content | Status |
|-----------|----------|---------|--------|
| 1. Project Selection | October 4, 2026 | Project topic, objectives, team roles, initial scope | Done in this document (Overview, Goals, Scope, Team) |
| 2. Project Planning | October 28, 2026 | Scope, feasibility study, risks, resources, activities, dependencies, initial schedule | In progress (this section) |
| 3. First working version | December 2, 2026 | Demonstrable software version | Planned |

## Feasibility Study

| Aspect | Assessment | Status |
|--------|-----------|--------|
| Technical | React and Node.js with PostgreSQL and Stripe test mode are standard and well documented. A booking and payment flow is achievable in the time available if the scope stays limited. | Feasible |
| Data | Airport data is available as an open dataset. Fuel price source is not yet found. | Partly open |
| Legal | Rules for sharing private flights (passenger transport, pilot licences, insurance) must be checked with the French aviation authority. | To verify |
| Economic | Price is computed from real costs and a small commission is taken. Commission level and who receives it are not yet decided. | To decide |
| Schedule | About 7 weeks from October 11 to December 2. Feasible only with the scope limited to the In Scope list. | Tight |

Conclusion: the project is feasible as a limited first version. The legal and fuel-price points must be checked before the design is frozen.

## Risks

| Risk | Impact | Likelihood | Mitigation |
|------|--------|------------|------------|
| Legal rules prevent sharing private flights as planned | High | Medium | Check the regulation early; adapt the model if needed |
| Pilot licence verification is harder than expected | Medium | High | Start with manual checks; automatic checks stay out of scope |
| Stripe Connect setup takes longer than planned | Medium | Medium | Begin with a single payment in test mode; payouts after |
| No reliable fuel price source | Medium | Medium | Use a fixed fuel price input in the first version, updated by hand |
| Scope grows beyond the In Scope list | High | Medium | Check every new feature against the Scope section |
| Team members unavailable near the deadline | High | Medium | Split tasks clearly; keep a weekly check-in |
| Airport dataset licence does not allow the intended use | Low | Low | Check the licence before loading the data |

## Resources

- **Team:** 4 members with defined roles (see Team).
- **Tools:** GitHub (code, issues, pull requests), VS Code, Git.
- **Services:** Stripe test account, Supabase (authentication and database, free tier), Vercel and Render (hosting, free tiers), OpenStreetMap (maps).
- **Data:** OurAirports (airports).
- **Documentation:** this file (`concept.md`) and `README.md`.

## Activities and Schedule

| Period | Activity | Owner |
|--------|----------|-------|
| Oct 11 – Oct 28 | Planning: scope, feasibility, risks, schedule (Milestone 2) | Fleur (lead), all |
| Oct 11 – Oct 25 | Legal check and fuel price source research | Anaïs |
| Oct 20 – Nov 5 | Design: data model, API outline, interface mock-ups | Antoine (UI), Mathis (data model) |
| Oct 28 – Nov 15 | Sprint 1: sign-up and login, airport loading, pilot flight publishing | Mathis, Antoine |
| Nov 10 – Nov 25 | Sprint 2: price calculation, booking, Stripe test payment | Mathis, Fleur |
| Nov 20 – Dec 1 | Testing and fixes: end-to-end tests of the booking flow | Mathis (lead), all |
| Nov 25 – Dec 1 | Documentation and demo preparation | Anaïs, Fleur |
| Dec 2 | First working version delivered | All |

Weekly check-in every week, and a status update in the GitHub issues.

## Dependencies

- Data model → API → interface (each depends on the one before).
- Authentication → pilot and client features.
- Airport data → flight search.
- Price formula → booking and payment.
- Stripe test account → payment flow.
- Legal check → final design of the pilot and payment flows.

## Open Questions

- [ ] Choose the source of airport data and confirm the dataset licence.
- [ ] Define how the pilot licence is verified. Automatic validation needs a reliable source, and in practice it may need a manual check.
- [ ] Define the price formula in detail (fuel, consumption, fees, insurance) and where fuel prices come from.
- [ ] Confirm who takes the commission (platform or pilot) and how much.
- [ ] Define the payment flow: when the client pays, when the pilot is paid, and what happens if a flight is cancelled.
- [ ] Define how the device location is used and how the user gives permission for it.
- [ ] Design the user interface (to be confirmed).
- [ ] Check the legal and regulatory framework for sharing private flights in France (passenger transport rules, aviation authority requirements).
- [x] Validate the platform decision (responsive PWA) and the front-end and back-end stack (React, Node.js).
- [ ] Validate the rest of the tech stack (database, authentication, payments, hosting, testing).

## Project Objectives (from the course)

By completing this project, the team should be able to:

- Apply the software development process to a practical project.
- Define the problem, scope, requirements and solution.
- Plan project tasks, milestones, resources, risks and dependencies.
- Design and implement the main software functions.
- Test and improve the developed software.
- Use version control to manage development.
- Work effectively as a team.
- Demonstrate an initial working software version by **December 2, 2026**.

The project follows the cycle: **Requirements → Design → Implementation → Testing → Maintenance & Version Control**.

## Version Control

The project is managed with **Git**, hosted on **GitHub**.

- The `main` branch always holds the latest working version.
- Each team member works on a separate branch and merges into `main` through a pull request.
- Commits use short, clear messages describing what changed.
- Progress is tracked through commits, branches and issues/milestones on GitHub.

## Team

| Member | Role |
|--------|------|
| **ANAIS** | Analysis team |
| **FLEUR** | Project manager |
| **MATHIS** | Development team and testing team |
| **ANTOINE** | Design team |
