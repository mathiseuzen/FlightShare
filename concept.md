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
- A native app can be added later, reusing the same back-end API.

Limits to keep in mind: push notifications on iPhone only work for installed web apps (iOS 16.4 and later), and some native features are less smooth than in a store app.

## Tech Stack

Validated by the team:

- **Front-end:** React.
- **Back-end:** Node.js.
- **Version control:** Git and GitHub, pull requests into `main` (see Version Control).

The database, authentication, maps, payments, hosting and testing tools will be chosen in the design phase (A8, A9).

## Open Questions

- [ ] Choose the source of airport data and confirm the dataset licence.
- [ ] Define how the pilot licence is verified. Automatic validation needs a reliable source, and in practice it may need a manual check.
- [ ] Define the price formula in detail (fuel, consumption, fees, insurance) and where fuel prices come from.
- [ ] Confirm who takes the commission (platform or pilot) and how much.
- [ ] Define the payment flow: when the client pays, when the pilot is paid, and what happens if a flight is cancelled.
- [ ] Define how the device location is used and how the user gives permission for it.
- [ ] Design the user interface (to be confirmed).
- [ ] Check the legal and regulatory framework for sharing private flights in France (passenger transport rules, aviation authority requirements).
- [x] Validate the platform decision (responsive PWA).
- [ ] Validate the front-end and back-end stack (React, Node.js): in validation.
- [ ] Choose the rest of the tech stack (database, authentication, maps, payments, hosting, testing) in the design phase.
