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
- Pilot sign-up and login, with the pilot role and a licence check through the French public API.
- Client destination search, with the departure airport found from the device location.
- Airport list for France, loaded from SIA AIP (sia.aip).
- Country is France for the first version. The data model stores the country on each airport and the currency on each flight, so other countries can be added later without a rewrite.
- Pilots publish flights (route, date, aircraft, seats).
- Price calculated by the platform from distance, fuel price and aircraft consumption.
- Client books seats for a number of passengers.
- Payment in Stripe test mode. The pilot is paid the full amount when the flight ends. No commission.
- Responsive web layout, installable as a PWA.
- Automated tests for the main booking and payment flow.

### Out of scope (not planned for the first version)

- Publishing a native app on the App Store or Google Play.
- Native mobile features beyond what a PWA offers.
- Licence checks beyond the French public API (manual review is the fallback).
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
2. The licence is checked through the French public API. If the API cannot confirm it, the platform checks it by hand.
3. Proposes a flight (route, date, aircraft, available seats).
4. The platform suggests a price per passenger. The pilot accepts it or proposes another price within ±30% of the suggestion (team proposal, to validate). A price outside the margin is refused.
5. Receives the full payment when the flight ends. No platform commission.

## Pricing

The price is calculated from real costs, so it cannot be abusive:

- Distance of the route.
- Current fuel price.
- Fuel consumption of the aircraft.
- Other operating costs (to be defined: airport fees, insurance, etc.).
- Divided by the number of passengers.

The platform calculates a **suggested price per passenger**. The pilot accepts it, or proposes another price within **±30%** of the suggestion. A price outside this margin is refused, and the margin is shown to the pilot.

**Justification and status:** this changes the first draft, where the pilot could not set the price at all. A 30% pilot margin lets the price follow the pilot's real cost context, while the suggestion stays objective. The ±30% margin is a team proposal, still to validate with the instructor.

The chosen price is stored with the flight and copied to each booking at confirmation. A later change of fuel price or flight cost does not change a confirmed booking. To change the number of passengers, the client cancels and books again, which creates a new hold at the current price.

There is no commission: the platform takes nothing from the payments.

If the pilot cancels a flight, every client is refunded in full from the held payments. The pilot receives nothing for that flight, so the cancellation costs the pilot.

## Booking and Payment Lifecycle

Seats are reserved before any money is taken, so two clients competing for the last seat cannot both be charged for it.

**States**

- Booking: *held* → *confirmed* → *cancelled*; or *held* → *expired*.
- Payment: authorization only during the hold, then *captured* at confirmation.
- Refund: *not required* → *pending* → *refunded* or *failed*.

**Steps**

1. **Hold.** The client picks seats. In one database transaction, the platform checks the seats left, decreases them and creates a *held* booking that lasts 15 minutes. If there are not enough seats, the booking is refused before any payment.
2. **Authorize.** The payment is created in Stripe (test mode) as an authorization only, with the booking ID as idempotency key. Nothing is captured yet.
3. **Confirm.** The client authorizes the payment. A conditional update changes the booking from *held* to *confirmed* only if the hold is still valid, and the payment is captured in the same step. Stripe notifications are stored by event ID, and a duplicate is ignored, so the booking is confirmed once.
4. **Fail or abandon.** A refused payment can be retried up to 3 times (team proposal) while the hold is valid. If all attempts fail, or the hold expires, the authorization is cancelled, the booking becomes *expired* and the seats are released.
5. **Capture fails.** The authorization is cancelled, the booking becomes *expired* and the seats are released.
6. **Cancel.** The client cancels a *confirmed* booking before departure. The booking becomes *cancelled* and the seats are released in the same transaction. The refund is tracked separately. A failed refund keeps the booking *cancelled*, is retried with the same idempotency key, and alerts the platform administrator. A *cancelled* booking never returns to *confirmed*.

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

- [ ] Confirm the SIA AIP data licence (sia.aip).
- [ ] Identify the French public API dataset that lists pilot licences, and the fallback when it does not answer.
- [ ] Validate the ±30% price margin (team proposal) and confirm the 15-minute hold and 3 payment attempts with the instructor.
- [ ] Define the price formula in detail (fuel, consumption, fees, insurance) and where fuel prices come from.
- [x] No commission in the first version.
- [x] Define the client payment flow and its states (see Booking and Payment Lifecycle).
- [x] Pilot is paid the full amount when the flight ends. If the pilot cancels, clients are refunded in full at the pilot's cost.
- [ ] Define how the payout is made in test mode (Stripe Connect or a manual transfer).
- [ ] Define how the device location is used and how the user gives permission for it.
- [ ] Design the user interface (to be confirmed).
- [ ] Check the legal and regulatory framework for sharing private flights in France (passenger transport rules, aviation authority requirements).
- [x] Validate the platform decision (responsive PWA).
- [ ] Validate the front-end and back-end stack (React, Node.js): in validation.
- [ ] Choose the rest of the tech stack (database, authentication, maps, payments, hosting, testing) in the design phase.
