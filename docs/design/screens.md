# Screens

Inventory of every screen of the first version, with the requirements it answers in [srs.md](../../srs.md) (version 0.7). Wireframes, visual rules and states are in [mockups.md](mockups.md).

| | |
|---|---|
| Owner | Antoine |
| Milestone | M4, mockups before Nov 11, 2026 |
| Status | Draft for the team walkthrough. Everything marked **Proposal** is not decided. |
| Visual direction | Blue style of the last front-end, inspired by SNCF and BlaBlaCar (2026-11-04). Existing screens change only when Antoine asks, one at a time (see [mockups.md](mockups.md#visual-direction)) |

## 1. App shell and navigation

One app shell for all roles: a top bar on desktop, the same links in a bottom tab bar on a phone (under 768 px, only when the role has 2 or more links, so not for admin). Sub pages get a back button. The links change by role. Built 2026-11-09, see [frontend/README.md](../../frontend/README.md#layout-and-components). The server also checks the role on every request (FR6), so hiding a link is never the only protection.

| Role | Top bar links | Button on the right | After login, lands on |
|------|---------------|---------------------|-----------------------|
| Logged out | Log in, Sign up | Sign up | Landing (S01) |
| Client | Search, My bookings | Account menu | Home and search (S10) |
| Pilot | My flights, My aircraft, Requests | **Publish a flight** | My flights (S20) |
| Admin | Licence checks, Refund alerts | Account menu | Licence checks (S30) |

The account menu holds Settings (S04) and Log out.

## 2. Screen inventory

Mockup links point to the wireframe in [mockups.md](mockups.md).

### Public and account

| ID | Screen | Who | Requirements | Main content | Notes | Mockup |
|----|--------|-----|--------------|--------------|-------|--------|
| S01 | Landing | Logged out | FR1, FR6, NFR1 | Hero "Share a private flight. Split the cost." with the search bar and a route illustration, three benefits (licensed pilots, cost shared with no commission, pay after approval), four-step strip (search, request seats, pay once approved, fly), pilot call to action, "Create an account" and "Log in" buttons | Proposal: the search bar is active, but submitting sends the visitor to log in (S03), then to the results, so FR6 ("every feature requires a login") still holds. A logged-in user is sent to their home page. No statistics shown. To confirm | [S01](mockups.md#s01-landing) |
| S02 | Sign up | Client, pilot | FR1, NFR3, NFR7 | Role choice, name, email, password, licence number for pilots | Licence field only for pilots. Pilot account starts as "licence pending" until the check passes (S30) | [S02](mockups.md#s02-sign-up) |
| S03 | Log in | Client, pilot, admin | FR1, FR6, NFR3 | Email, password, error message | One page for all roles. The error does not say which field is wrong | [S03](mockups.md#s03-log-in) |
| S04 | Account settings | Client, pilot | NFR7, currency (status.md) | Currency (default EUR), name and email, delete account | Delete needs a confirmation step and the password | [S04](mockups.md#s04-account-settings) |
| S05 | Not found and access denied | All | FR6 | Message, link to the user's home page | Shown when a role opens a page of another role | [S05](mockups.md#s05-not-found-and-access-denied) |

### Client

| ID | Screen | Requirements | Main content | Notes | Mockup |
|----|--------|--------------|--------------|-------|--------|
| S10 | Home and search | FR3, FR8, NFR2 | Search bar (From, To, Date, Passengers), popular routes, option "include nearby airports" | Departure from location, or typed if location is refused. Airport suggestions come from the SIA AIP list (FR8). Date and Passengers are design additions to FR3, to confirm | [S10](mockups.md#s10-home-and-search) |
| S11 | Flight results | FR3, FR7 | Flight cards: times, airports, aircraft, seats left, price per passenger. Sort and filters | Shows the departure airport on every card (needed with nearby airports). Only flights with enough seats for the passengers asked | [S11](mockups.md#s11-flight-results) |
| S12 | Flight detail and seat request | FR5, FR15 | Route, date, aircraft, pilot, "Request seats" card: passengers select, total, "Send request" | Since 2026-11-09: no payment, no hold. The request is pending until the pilot approves (S26) | [S12](mockups.md#s12-flight-detail-and-booking) |
| S13 | Payment (postponed) | FR9, FR12, FR13 | Hold timer, Stripe card form, retry message (3 tries) | Test mode banner. Card data never reaches our server (NFR3) | [S13](mockups.md#s13-payment) |
| S14 | Hold expired or payment failed (postponed) | FR11, FR13 | Reason, "you were not charged", back to search | Two variants: hold expired, all 3 payment tries failed | [S14](mockups.md#s14-hold-expired-or-payment-failed) |
| S15 | Booking confirmed (postponed) | FR12 | Summary, status, link to My bookings | | [S15](mockups.md#s15-booking-confirmed) |
| S16 | My bookings | FR5, FR10, FR14, FR16 | Request cards with their status, Cancel button | Status labels in section 3. Refund status hidden while payment is postponed | [S16](mockups.md#s16-my-bookings) |
| S17 | Cancel booking | FR10, FR14 | Confirmation step, refund amount, keep or cancel | Built as a confirm dialog on S16, without refund amount (nothing is charged). Refund amount waits for the rules in [ideas.md](../ideas.md) | [S17](mockups.md#s17-cancel-booking) |

### Pilot

| ID | Screen | Requirements | Main content | Notes | Mockup |
|----|--------|--------------|--------------|-------|--------|
| S20 | My flights (pilot home) | FR1, FR2, FR16, FR17 | Licence status banner, flights with seats booked, cancel flight, "end of flight" button | "End of flight" enabled only after the departure time. Publishing is blocked while the licence is pending | [S20](mockups.md#s20-my-flights) |
| S21 | My aircraft | FR2 | Aircraft list with registration and fuel consumption | | [S21](mockups.md#s21-my-aircraft) |
| S22 | Add or edit aircraft | FR2 | Model, registration, seats, fuel consumption (L/h) | Consumption control (range limits, reference table) is still open, see status.md | [S22](mockups.md#s22-add-or-edit-aircraft) |
| S23 | Publish a flight | FR2, FR4 | Route, date, departure time, aircraft, seats, suggested price with its breakdown, price field limited to ±30% | Allowed range shown in text. A published flight cannot be edited | [S23](mockups.md#s23-publish-a-flight) |
| S24 | Cancel flight | FR16 | Warning, number of clients refunded, confirm | All clients are refunded in full and the pilot receives nothing | [S24](mockups.md#s24-cancel-flight) |
| S25 | Payout status | FR17 | Flight, arrival time, amount, payout status | Simulated in test mode | [S25](mockups.md#s25-payout-status) |
| S26 | Seat requests | FR5, NFR4 | Requests on the pilot's flights, tabs by status, client name, seats, Approve and Reject | Added 2026-11-09. Approve is refused when too few seats are left | none yet |

### Admin

| ID | Screen | Requirements | Main content | Notes | Mockup |
|----|--------|--------------|--------------|-------|--------|
| S30 | Licence checks | FR1 | Pending pilots, licence number, API result, approve or reject | Manual fallback when the public API gives no answer. Open: how admin accounts are created (status.md). Proposal: seeded by the team, no sign-up screen | [S30](mockups.md#s30-licence-checks) |
| S31 | Refund alerts | FR14 | Failed refunds, retries done, retry button | | [S31](mockups.md#s31-refund-alerts) |

## 3. Status labels

Every status is shown as **text with an icon**, never colour alone (NFR6). Booking status and refund status are separate fields (FR14).

| Field | Value | Label shown | Meaning |
|-------|-------|-------------|---------|
| Booking | pending | Pending | Request sent, waiting for the pilot. Takes no seat |
| Booking | approved | Approved | The pilot accepted, the seats are the client's |
| Booking | rejected | Rejected | The pilot refused |
| Booking | cancelled | Cancelled | Cancelled by the client (or later by the pilot). Final |
| Refund | not required | Refund: not required | Nothing was captured, or booking not cancelled |
| Refund | pending | Refund: pending | Refund requested, not finished |
| Refund | refunded | Refund: refunded | Money returned |
| Refund | failed | Refund: failed, we are retrying | Platform retries and alerts an admin (S31) |
| Licence | pending / approved / rejected | Licence: pending / verified / rejected | Shown to the pilot (S20) and the admin (S30) |
| Flight (**Proposal**) | upcoming / departed / completed / cancelled | Upcoming / Departed / Completed / Cancelled | Computed from the departure time, the end of flight and cancellation. Not in the SRS data model yet |
| Payout | waiting / paid (simulated) | Waiting for arrival / Paid (simulated) | FR17 |

## 4. Main user flows

**Client books a seat**
S03 Log in, S10 Search, S11 Results, S12 Detail, "Send request", then S16 My bookings (pending). The pilot approves or rejects in S26. From S16 the client can cancel (S17). Payment (S13, S14, S15) is postponed (2026-11-09).

**Pilot publishes and completes a flight**
S02 Sign up as pilot, S30 licence approved by an admin, S23 Publish, S20 My flights. On arrival (location) or with "End of flight" after departure time, the payout shows in S25. Before departure, S24 cancels the flight and refunds every client.

**Admin**
S03 Log in, S30 approve or reject licences, S31 handle failed refunds.

## 5. Requirements coverage

Each requirement has at least one screen, or a reason why not.

| Requirement | Screens |
|-------------|---------|
| FR1 | S01, S02, S03, S20, S30 |
| FR2 | S20, S21, S22, S23 |
| FR3 | S10, S11 |
| FR4 | S23 |
| FR5 | S12, S16, S26 |
| FR6 | S01, S03, S05, shell navigation |
| FR7 | S11, S12 |
| FR8 | No screen of its own: feeds the airport suggestions in S10 and S23 |
| FR9 | S13 |
| FR10 | S16, S17 |
| FR11 | S12, S13, S14 |
| FR12 | S13, S15 |
| FR13 | S13, S14 |
| FR14 | S16, S17, S31 |
| FR15 | S12, S16 |
| FR16 | S16, S20, S24 |
| FR17 | S20, S25 |
| NFR1 | All screens (responsive, installable PWA) |
| NFR2 | S10, S11 (loading state if the search is slow) |
| NFR3 | S02, S03, S13 |
| NFR6 | All screens, rules in [mockups.md](mockups.md#accessibility-rules) |
| NFR7 | S02, S04, location prompt in S10 and S20 |

NFR4, NFR5 and NFR8 concern the back end and data model, so they have no screen.

## 6. Open points

| # | Point | Proposal | Who decides |
|---|-------|----------|-------------|
| 1 | Search before login (FR6 says every feature needs a login) | Landing shows the search bar, submit asks to log in | Team, at the SRS walkthrough |
| 2 | Nearby airports radius | 100 km | Team |
| 3 | Date and Passengers in the search bar (not in FR3) | Keep both: Passengers hides flights without enough seats | Team |
| 4 | Admin account creation | Seeded by the team, no sign-up screen | Team |
| 5 | Refund amount on S17 | Waits for the refund rules in [ideas.md](../ideas.md) | Team |
| 6 | Flight status (upcoming, departed, completed, cancelled) | Add to the data model | Team |
| 7 | Colour palette | Decided 2026-11-04 (blue style of the last front-end), contrast checked in [mockups.md](mockups.md#design-tokens) | Done (Antoine) |
| 8 | Pilot publishing while licence is pending | Blocked, with a message | Team |

Settled while mocking up (still to confirm at the walkthrough): price margin shown as text under the field, hold expiry returns to S14, one shared shell with role-based links, accessibility rules written once for all screens.
