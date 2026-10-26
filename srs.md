# FlightShare: Software Requirements Specification

SRS for the course project (SwE4R, Fall 2026), following the course guide. Details: product in [concept.md](concept.md), plan in [project-plan.md](project-plan.md).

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
| **Pilots** | Share the cost of their flights and fill empty seats | Publish flights and receive payouts. Consulted in validation. |
| **Platform team** (administrators) | Check pilot licences by hand, handle commission and cancellations | Back-office work, not yet a role in the app. To be defined in design. |
| **Course instructor** (Prof. Essaid Meryam) | The project meets the SwE4R requirements | Reviews the SRS at each milestone. Attends the demo on December 2. |
| **French civil aviation authority** (DGAC) | Safe rules for passenger transport | Indirect: checked through the legal review (open question in [concept.md](concept.md)). |
| **External services** (Stripe, airport dataset, fuel price source) | Provide payments and data | Connected through APIs or datasets (see section 2). |

### 1.3 Project Scope

**Included (first version):**
- Sign-up and login for clients and pilots (pilots give a licence number).
- Pilots publish flights (route, date, aircraft, seats).
- Clients search flights by destination, with the departure airport found from the device location.
- Price calculated by the platform from distance, fuel price and aircraft consumption.
- Seat booking and payment in test mode, with pilot payout and commission.
- Responsive layout, installable as a PWA.

**Not included:**
- Native app on the App Store or Google Play.
- Automatic verification of pilot licences.
- Real-money payments.
- Chat, real-time flight tracking, insurance handling.
- Countries other than France.

**Deliverables:** working software (web app) with source code on GitHub, this SRS, the project plan, a test plan with test results, final documentation and slides, and a demo on December 2, 2026.

**Main limitations:** France only; payments in test mode; licences checked by hand; about 2 weeks for implementation; student team of 4.

## 2. Feasibility Study

| Type | Question | Answer | Verdict |
|------|----------|--------|---------|
| **Technical** | Does the team have the programming skills, hardware and software? | The stack (React and Node.js) is proposed and still being validated by the team. The team learns the basics at the start of implementation. Standard laptops are enough, no special hardware. Hardest parts (payment, price) are simplified: test mode and a fixed fuel price. | Feasible |
| **Integration** | Can it work with existing platforms or APIs? | No university or airline system is needed. It uses an open airport dataset, the Stripe test API for payments, the browser geolocation, and a map service (to choose, with a free tier). | Feasible |
| **Time** | Can it be done between Sep 28 and Dec 2, 2026? | 10 weeks in total, but only about 2 weeks for implementation (Nov 12 - 25) and 1 week for testing. Possible only with the scope limited to the list above. | Tight |
| **Economic** | What does it cost to build, deploy and maintain? | Development: 0 €, with free tools (GitHub, VS Code, React, Node.js). Deployment: free hosting tier and test payments, expected 0 €. Maintenance after the course is not funded yet. Benefits: clients pay less for a private flight, pilots fill empty seats, and the platform keeps a small commission. | Feasible |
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
| Clients need to trust the pilot | FR1 (licence number), manual check by the platform team |

## 4. Software Requirement Specification

### 4.1 Functional Requirements

| ID | Requirement |
|----|-------------|
| FR1 | A user can sign up and log in as a **client** or as a **pilot**. A pilot gives a licence number at sign-up. |
| FR2 | A pilot can publish a flight with the route, the date, the aircraft and the number of available seats. |
| FR3 | A client can search flights by destination. The departure airport is found from the device location (with the user's permission). |
| FR4 | The platform calculates the price from the distance, the fuel price and the aircraft consumption, and divides it by the number of passengers. A pilot cannot set the price freely. |
| FR5 | A client can book one or more seats and pay their share online (test mode). Seats are held before payment (FR11). The pilot receives the payment minus the platform commission. |
| FR6 | Every feature requires a login. Each role only reaches its own pages and actions: a client cannot publish a flight, a pilot cannot book one. |
| FR7 | Each flight shows its departure airport, destination, date, aircraft, seats left and price per passenger. |
| FR8 | The platform loads the list of French airports from an open dataset, and stores the country on each airport. |
| FR9 | Payments are sent to a payment provider in test mode (Stripe). The platform records the payment result before it confirms a booking. |
| FR10 | A client can cancel a confirmed booking before departure, which releases the seats for other clients. Refund rules are basic (see Scope). Booking status and refund status are recorded separately (FR14). |
| FR11 | **Seat hold.** When a client books, the platform reserves the seats in one database transaction before any payment is taken. A hold lasts 10 minutes. If not enough seats are left, the booking is refused and nothing is charged. Expired holds release their seats. |
| FR12 | **Payment confirmation.** A booking becomes *confirmed* only when the payment provider reports success for it. Each payment notification is stored with its provider event ID. A notification already processed changes nothing, so a booking is never confirmed or charged twice. |
| FR13 | **Payment retries.** A failed or abandoned payment leaves the hold in place until it expires. The client can pay again on the same hold. A success notification that arrives after the hold expired is not confirmed: the payment is refunded automatically. |
| FR14 | **Cancellation and refund.** A booking has two independent states: booking status (*held*, *confirmed*, *expired*, *cancelled*) and refund status (*none*, *pending*, *succeeded*, *failed*). Cancelling sets the booking to *cancelled* and releases its seats at once. The refund is then tracked on its own. A failed refund is retried and does not reopen the booking. |
| FR15 | **Price fixed at booking.** The price per passenger is calculated when the booking is created and stored with it. Later changes to fuel price or flight data do not change it. Changing the number of passengers means cancelling and booking again (new hold, new price). |

### 4.2 Non-functional Requirements

| ID | Category | Requirement |
|----|----------|-------------|
| NFR1 | Usability | The app works on a phone and on a desktop (responsive layout) and can be installed as a PWA. |
| NFR2 | Performance | A flight search returns its results in under 3 seconds in normal use. |
| NFR3 | Security | Passwords are stored hashed, all traffic uses HTTPS, and each role only reaches its own features. Card details are never stored by the platform. |
| NFR4 | Reliability | A seat cannot be booked twice: held and confirmed seats never exceed seats offered, even with simultaneous bookings. |
| NFR5 | Maintainability | The main booking and payment flow is covered by automated tests, and the data model stores the country on each airport and the currency on each flight. |
| NFR6 | Accessibility | The main pages follow WCAG 2.1 level AA (text contrast, labelled form fields, keyboard use). Checked with an automated tool during testing. |
| NFR7 | Privacy | Personal data (name, email, licence number) is kept only as needed, and users can ask for it to be deleted (GDPR). The device location is used only with permission for the airport search and is not stored. |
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

## 7. Prerequisites for Software Development

| Area | Needed | Who | Status |
|------|--------|-----|--------|
| **Skills** | React, Node.js, Git and GitHub | Antoine (front-end), Mathis (back-end), all for Git | Basics learned at the start of implementation (Nov 12) |
| **Domain knowledge** | Private flight rules in France, pilot licence basics, flight costs (fuel, consumption, fees) | Mathis, Fleur | Legal check still open |
| **Development tools** | VS Code, Node.js, GitHub repository | All | Ready |
| **Services** | Stripe test account, hosting and database (free tier), map service | Mathis | To choose in design (A8, A9) |
| **Data** | Open French airport dataset, fuel price source | Mathis | To choose and check the licence in design |
| **Test devices** | One phone and one desktop browser | Anaïs | To prepare before testing (Nov 18) |
