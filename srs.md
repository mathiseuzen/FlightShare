# FlightShare: Software Requirements Specification

SRS for the course project (SwE4R, Fall 2026), following the course guide. Plan in [project-plan.md](project-plan.md).

## 1. Requirement Engineering Process

### 1.1 Project Overview

| Item | Description |
|------|-------------|
| **Project name** | FlightShare |
| **Team** | Fleur (project manager, configuration), Anaïs (analysis, testing), Antoine (design, front-end), Mathis (back-end) |
| **Problem** | A private flight is expensive for one traveller, and seats often stay empty. There is no simple way to share the cost with other travellers. |
| **Solution** | A responsive web app (installable as a PWA) where licensed pilots offer flights and clients join them. The price is calculated from real costs and split between the passengers. |
| **Primary objective** | Let passengers share the cost of a private flight, with a fair and objective price, and deliver a working first version by **December 2, 2026**. |

### 1.2 Stakeholders

| Stakeholder | Interest in the system | How they take part |
|-------------|------------------------|--------------------|
| **Clients** (passengers) | Cheaper private flights, a simple search and booking | Main users. Consulted in validation (section 5). |
| **Pilots** | Share the cost of their flights and fill empty seats | Publish flights and receive the payment when the flight ends. Consulted in validation. |
| **Administrators** (platform team) | Check pilot licences by hand, handle licence exceptions and receive refund alerts | Back-office role, used for the demo. Not a public user. Accounts are created by the team. |
| **Course instructor** (Prof. Essaid Meryam) | The project meets the SwE4R requirements | Reviews the SRS at each milestone. Attends the demo on December 2. |
| **French civil aviation authority** (DGAC) | Safe rules for passenger transport | Indirect: checked through the legal review (open question in section 2). |
| **External services** (Stripe, French public API for licences, fuel price source) | Provide payments and data | Connected through APIs or datasets (see section 2). |

### 1.3 Project Scope

**Included (first version):**
- Sign-up and login for clients and pilots (pilots give a licence number, checked with the French public API).
- Pilots publish flights (route, date, aircraft, seats).
- Clients search flights by destination, with the departure airport found from the device location.
- Price calculated by the platform from distance, fuel price and aircraft consumption.
- Seat booking and payment in test mode. The pilot receives the full amount when the flight ends. No platform commission.
- Responsive layout, installable as a PWA.

**Not included:**
- Native app on the App Store or Google Play.
- Real-money payments.
- Chat, real-time flight tracking, insurance handling.
- Countries other than France.

**Deliverables:** working software (web app) with source code on GitHub, this SRS, the project plan, a test plan with test results, final documentation and slides, and a demo on December 2, 2026.

**Main limitations:** France only; payments in test mode; licences checked through the public API with a manual fallback; about 2 weeks for implementation; student team of 4.

## 2. Feasibility Study

| Type | Question | Answer | Verdict |
|------|----------|--------|---------|
| **Technical** | Does the team have the programming skills, hardware and software? | The stack (React and Node.js) is proposed and still being validated by the team. The team learns the basics at the start of implementation. Standard laptops are enough, no special hardware. Hardest parts (payment, price) are simplified: test mode and a fixed fuel price. | Feasible |
| **Integration** | Can it work with existing platforms or APIs? | No university or airline system is needed. It uses the OurAirports CSV file for airports, the French public API for pilot licences, the Stripe test API for payments, the browser geolocation, and a map service (to choose, with a free tier). | Feasible |
| **Time** | Can it be done between Sep 28 and Dec 2, 2026? | 10 weeks in total, but only about 2 weeks for implementation (Nov 12 - 25) and 1 week for testing. Possible only with the scope limited to the list above. | Tight |
| **Economic** | What does it cost to build, deploy and maintain? | Development: 0 €, with free tools (GitHub, VS Code, React, Node.js). No deployment: the app runs locally for the course, so hosting costs 0 €. Maintenance after the course is not funded yet. Benefits: clients pay less for a private flight, pilots fill empty seats, and the platform takes no commission in the first version. | Feasible |
| **Operational** | Will the software be useful and easy to operate? | Useful: it makes private flights cheaper and prices are fair. Easy: a client searches, picks a flight and pays in a few steps, and a pilot only enters the flight (price is automatic). The legal rules for sharing private flights in France still have to be checked. | Feasible, legal check needed |
| **Resource** | Are enough team members and resources available? | 4 students with defined roles and free tools. Mathis carries the back-end, so Antoine takes the front-end and Anaïs and Fleur take testing. | Feasible, workload risk |

**Conclusion:** the project is feasible as a limited first version. The legal check and the fuel price source must be settled before the design is frozen (milestone 4).

## 3. Requirement Gathering

**Methods (planned, not yet done):**

| Method | What we collect | Who | When |
|--------|-----------------|-----|------|
| Competitor analysis | Existing private aviation sharing and booking services: features, prices, gaps | Anaïs | Before Nov 4 |
| Short survey | How often clients fly privately, what stops them from sharing, how pilots fill seats | Anaïs | Before Nov 4 |
| Interviews | 2 to 3 clients and 1 to 2 pilots, to check the flows in section 4 | Fleur, Anaïs | Before Nov 11 |

**Expected features and pain points:**

| Pain point or need | Answered by |
|--------------------|-------------|
| One traveller pays the full cost of a private flight | FR4, FR5 (cost split between passengers) |
| Seats stay empty on flights that are already planned | FR2, FR5 (publish seats, book them) |
| Clients do not know if a price is fair | FR4 (price from real costs) |
| Clients do not know which airport to use | FR3 (departure airport from location) |
| Clients need to trust the pilot | FR1 (licence number), checked with the French public API |

## 4. Software Requirement Specification

### 4.1 Functional Requirements

| ID | Requirement |
|----|-------------|
| FR1 | A user can sign up with an email and a password, and log in, as a **client** or as a **pilot**. A pilot also gives a licence number, licence type and expiry date at sign-up. The licence is checked with the French public API, or by hand by an admin. A pilot can publish flights only once the licence is verified. |
| FR2 | A pilot can publish a flight with the route, the date, the departure time, the aircraft and the number of available seats. The pilot enters the aircraft list and its fuel consumption. A published flight cannot be changed by the pilot. |
| FR3 | A client can search flights by destination. The departure airport is found from the device location (with the user's permission). Without permission, the client types the airport by hand. The client can also choose to include airports near the chosen departure airport (radius to confirm, 100 km proposed), off by default. Each result shows its departure airport. |
| FR4 | The platform calculates a suggested price per passenger from the distance, the fuel price, the aircraft consumption and the number of passengers. The pilot accepts the suggested price or proposes another one within ±30% of it. A price outside this margin is refused, and the allowed margin is shown. The chosen price is stored with the flight and copied to each booking at confirmation. (The 30% margin is a team proposal to validate.) |
| FR5 | A client can request one or more seats on a flight. The request is *pending* until the pilot of the flight approves or rejects it. Only approved seats count against the seats offered, and a request is never approved beyond them. Paying the share online (test mode) is postponed; when built, the pilot receives the full payment when the flight ends, with no platform commission. |
| FR6 | Every feature requires a login. Each role only reaches its own pages and actions: a client cannot publish a flight, a pilot cannot book one. |
| FR7 | Each flight shows its departure airport, destination, date, aircraft, seats left and price per passenger. |
| FR8 | The platform knows the French airports from a CSV file (OurAirports) loaded into its database by the seed, with their ICAO code, name, city and position. Airports outside France are refused. No airport API is called. |
| FR9 | Payments are sent to a payment provider in test mode (Stripe). The platform records the payment result before it confirms a booking. |
| FR10 | A client can cancel a pending or approved request before departure, which releases the seats for other clients. The refund amount depends on how close the cancellation is to departure (rules under discussion, see docs/ideas.md). Booking status and refund status are recorded separately (FR14). |
| FR11 | *Postponed* (v0.11, with payment). **Seat hold.** When a client books, the platform reserves the seats in one database transaction before any payment is taken, and only if enough seats are left. A hold lasts 15 minutes. The payment is created as an authorization only (not captured) during the hold. If not enough seats are left, the booking is refused and nothing is charged. Expired holds release their seats. |
| FR12 | **Payment confirmation.** A booking becomes *confirmed* only if its hold is still valid: a conditional update changes it from *held* to *confirmed*, and the payment is captured in the same step. Each Stripe notification is stored with its event ID, and a duplicate is ignored. A booking is therefore confirmed and charged only once. |
| FR13 | **Payment retries.** A failed payment can be retried up to 3 times while the hold is valid. If all attempts fail, or the hold expires, the booking becomes *expired*, the authorization is cancelled and the seats are released. If the capture fails, the authorization is cancelled and the seats are released. |
| FR14 | **Cancellation and refund.** Cancelling a confirmed booking before departure sets it to *cancelled* and releases its seats in one transaction. The refund is tracked separately, with refund status *not required*, *pending*, *refunded* or *failed*. A failed refund keeps the booking *cancelled*, is retried with the same idempotency key, and alerts the platform administrator. A cancelled booking never returns to *confirmed*, and cancelling an already cancelled booking creates no second refund. |
| FR15 | **Price fixed at booking.** The price per passenger is calculated when the booking is created and stored with it. Later changes to fuel price or flight data do not change it. Changing the number of passengers means cancelling and booking again (new request, new price). |
| FR16 | **Pilot cancellation.** If the pilot cancels a flight, every booked client is refunded in full. The refund comes from the held payments, so the pilot receives nothing for that flight. |
| FR17 | **Payout.** The platform pays the held payments to the pilot when the pilot arrives at the destination. Arrival is detected from the pilot's device location. If location is not available, the pilot can press an "end of flight" button, which is only enabled after the scheduled departure time. The payout is simulated in test mode: no real transfer is made. |

### 4.2 Non-functional Requirements

| ID | Category | Requirement |
|----|----------|-------------|
| NFR1 | Usability | The app is fully responsive: every page works on phones (from 320 px wide), tablets and desktops, with no horizontal scrolling and no feature missing on small screens. It can be installed as a PWA. |
| NFR2 | Performance | A flight search returns its results in under 3 seconds in normal use. |
| NFR3 | Security | Passwords are stored hashed, all traffic uses HTTPS, and each role only reaches its own features. Card details are never stored by the platform. |
| NFR4 | Reliability | A seat cannot be booked twice: approved seats never exceed seats offered, even with simultaneous approvals. Tested with 20 simultaneous approvals of 1-seat requests on a 5-seat flight. |
| NFR5 | Maintainability | The main booking and payment flow is covered by automated tests, and the data model stores the country on each airport and the currency on each flight. |
| NFR6 | Accessibility | The main pages follow WCAG 2.1 level AA (text contrast, labelled form fields, keyboard use). Checked with an automated tool during testing. |
| NFR7 | Privacy | Personal data (name, email, licence number) is kept only as needed, and users can ask for it to be deleted (GDPR). The device location is used only with permission, for the airport search and for the arrival check (FR17), and is not stored. |
| NFR8 | Growth | The back-end API and the data model are separate from the front-end, so features, countries and users can be added without a rewrite. First-version target: a few hundred users and a few hundred flights (to confirm in design). |

## 5. Software Requirement Validation

| Technique | What is checked | Who | When |
|-----------|-----------------|-----|------|
| Team walkthrough | Each FR and NFR is clear, testable and not duplicated | Anaïs, all team | Before Nov 4 (milestone 3) |
| Mockups | Login, search, flight list, booking and publishing screens | Antoine | Before Nov 11 (milestone 4) |
| Walkthrough with users | Clients and pilots (from the interviews) follow the main flows without help | Anaïs, Fleur | Before Nov 11 (milestone 4) |
| Traceability check | Each FR has at least one test in the test plan | Anaïs | Nov 25 (milestone 6) |
| Instructor review | Feedback on the SRS at each milestone | Fleur | Each milestone |

Stakeholder feedback is recorded in the change log (section 6) so every change to a requirement has a reason.

## 6. Software Requirement Management

- **IDs:** requirements are numbered FR1, FR2, ... and NFR1, NFR2, ... An ID is never reused. A removed requirement is marked *Removed*, not deleted.
- **Versioning:** the SRS is in Git. Changes go through a branch and a pull request into `main`, as described in the [README](README.md).
- **Tracking:** work items are GitHub issues (A1 to A19). An issue or pull request that changes a requirement names its ID.
- **Access:** every team member reads the latest version on `main`. The version number at the top of the change log tells which version is current.

**Change log:**

| Version | Date | Change | By |
|---------|------|--------|----|
| 0.1 | Oct 2026 | Short SRS: overview, scope, feasibility, FR1 to FR5, NFR1 to NFR5 | Team |
| 0.2 | Oct 19, 2026 | Aligned with the course guide: stakeholders, integration feasibility, requirement gathering, FR6 to FR10, NFR6 to NFR8, validation, management and prerequisites | Team |
| 0.3 | Oct 26, 2026 | Booking and payment lifecycle after instructor feedback: seat hold before payment (FR11), confirmation and repeated notifications (FR12), retries (FR13), separate booking and refund states (FR14), price fixed at booking (FR15); NFR4 covers held seats | Team |
| 0.4 | Oct 26, 2026 | Team 6 recap applied: suggested price with a ±10% pilot margin (FR4), authorization at hold and capture at confirmation (FR11, FR12), 3 payment attempts (FR13), refund statuses not required / pending / refunded / failed (FR14), test cases for FR4, FR5 and NFR4 | Team |
| 0.5 | Oct 26, 2026 | Airport data from SIA AIP; licence check through the French public API; hold 15 minutes; suggested price margin ±30%; no commission; pilot cancellation refunds clients in full; payout when the flight ends (FR16, FR17) | Team |
| 0.6 | Oct 28, 2026 | Answers from the team: pilot enters the departure time and cannot edit a published flight (FR2); manual airport entry without location (FR3); cancellation refund rules moved to ideas, under discussion (FR10); payout on arrival detected by location, with an end-of-flight button after departure, simulated in test mode (FR17); location used for arrival check (NFR7); admins defined (1.2); no hosting (section 2 and 7) | Team |
| 0.7 | Oct 28, 2026 | Search can include nearby airports on request, off by default (FR3); each result shows its departure airport (FR3) | Antoine |
| 0.7 | Oct 28, 2026 | NFR1: the app must be fully responsive, from 320 px phones to desktops | Team |
| 0.8 | Oct 28, 2026 | FR1: sign-up with email and password; pilots add licence type and expiry; publication only after the licence is verified | Team |
| 0.9 | Oct 28, 2026 | FR8: airports looked up by ICAO code with the airportdb.io API and cached in the database, because the SIA AIP has no usable API | Team |
| 0.10 | Nov 2, 2026 | FR8: no airport API any more; French airports come from the OurAirports CSV file loaded into the database | Team |
| 0.11 | Nov 9, 2026 | Teacher brief (Team 6): focus on flight discovery and request approval, payment can wait. FR5: seat request approved or rejected by the pilot, states pending / approved / rejected / cancelled, never approved beyond capacity. FR10: client cancels a pending or approved request. FR11 postponed; payment (FR9, FR12, FR13) and refunds (FR14) postponed. FR15: new request instead of new hold. NFR4: tested on approvals | Mathis |
| 0.12 | Nov 9, 2026 | *Proposed, to confirm with the team:* payment after approval (option A). FR9: the client pays an approved request through Stripe Checkout (test mode). FR12: a signed Stripe webhook confirms payment, duplicates ignored. FR13: 3 payment attempts, each Checkout session counts. FR14: cancelling a paid request refunds it in full (partial rules open, see [ideas.md](docs/ideas.md)). New status `paid`; seats count approved and paid. FR11 (hold) not built under this option. The wording of FR9, FR12 and FR13 above still describes the hold flow; rewrite it once the team confirms | Mathis |

## 7. Prerequisites for Software Development

| Area | Needed | Who | Status |
|------|--------|-----|--------|
| **Skills** | React, Node.js, Git and GitHub | Antoine (front-end), Mathis (back-end), all for Git | Basics learned at the start of implementation (Nov 12) |
| **Domain knowledge** | Private flight rules in France, pilot licence basics, flight costs (fuel, consumption, fees) | Mathis, Fleur | Legal check still open |
| **Development tools** | VS Code, Node.js, GitHub repository | All | Ready |
| **Services** | Stripe test account, map service (OpenStreetMap with Leaflet). No hosting: the app runs locally | Mathis | Chosen (see docs/status.md) |
| **Data** | OurAirports CSV file for airports, French public API for licences, fuel price source. Aircraft consumption entered by the pilot | Mathis | Check the licences in design |
| **Test devices** | One phone and one desktop browser | Anaïs | To prepare before testing (Nov 18) |
