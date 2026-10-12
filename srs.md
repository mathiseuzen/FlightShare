# FlightShare: Software Requirements Specification

Short SRS for the course project (SwE4R, Fall 2026). Details: product in [concept.md](concept.md), plan in [project-plan.md](project-plan.md).

## 1. Project Overview

| Item | Description |
|------|-------------|
| **Project name** | FlightShare |
| **Team** | Fleur (project manager, configuration), Anaïs (analysis, testing), Antoine (design, front-end), Mathis (back-end) |
| **Problem** | A private flight is expensive for one traveller, and seats often stay empty. There is no simple way to share the cost with other travellers. |
| **Solution** | A responsive web app (installable as a PWA) where licensed pilots offer flights and clients join them. The price is calculated from real costs and split between the passengers. |
| **Target users** | **Clients**: travellers who want a cheaper private flight. **Pilots**: licensed pilots who want to share the cost of their flights. |
| **Objectives** | Let passengers share the cost of a private flight. Keep prices fair and objective. Deliver a working first version by **December 2, 2026**. |

## 2. Project Scope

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

## 3. Feasibility Study

| Type | Question | Answer | Verdict |
|------|----------|--------|---------|
| **Technical** | Does the team have the programming skills, hardware and software? | The stack is React and Node.js, validated by the team and well documented. The team learns the basics at the start of implementation. Standard laptops are enough, no special hardware. Hardest parts (payment, price) are simplified: test mode and a fixed fuel price. | Feasible |
| **Time** | Can it be done between Sep 28 and Dec 2, 2026? | 10 weeks in total, but only about 2 weeks for implementation (Nov 12 - 25) and 1 week for testing. Possible only with the scope limited to the list above. | Tight |
| **Economic** | Does it need paid software, equipment, APIs or services? | No. Tools are free (GitHub, VS Code, React, Node.js). Other services use free tiers and test modes. Total cost: **0 €**. | Feasible |
| **Operational** | Will the software be useful and easy to operate? | Useful: it makes private flights cheaper and prices are fair. Easy: a client searches, picks a flight and pays in a few steps, and a pilot only enters the flight (price is automatic). The legal rules for sharing private flights in France still have to be checked. | Feasible, legal check needed |
| **Resource** | Are enough team members and resources available? | 4 students with defined roles and free tools. Mathis carries the back-end, so Antoine takes the front-end and Anaïs and Fleur take testing. | Feasible, workload risk |

**Conclusion:** the project is feasible as a limited first version. The legal check and the fuel price source must be settled before the design is frozen (milestone 4).

## 4. Functional Requirements

| ID | Requirement |
|----|-------------|
| FR1 | A user can sign up and log in as a **client** or as a **pilot**. A pilot gives a licence number at sign-up. |
| FR2 | A pilot can publish a flight with the route, the date, the aircraft and the number of available seats. |
| FR3 | A client can search flights by destination. The departure airport is found from the device location (with the user's permission). |
| FR4 | The platform calculates the price from the distance, the fuel price and the aircraft consumption, and divides it by the number of passengers. A pilot cannot set the price freely. |
| FR5 | A client can book one or more seats and pay their share online (test mode). The pilot receives the payment minus the platform commission. |

## 5. Non-Functional Requirements

| ID | Category | Requirement |
|----|----------|-------------|
| NFR1 | Usability | The app works on a phone and on a desktop (responsive layout) and can be installed as a PWA. |
| NFR2 | Performance | A flight search returns its results in under 3 seconds in normal use. |
| NFR3 | Security | Passwords are stored hashed, all traffic uses HTTPS, and each role only reaches its own features. Card details are never stored by the platform. |
| NFR4 | Reliability | A seat cannot be booked twice: booked seats never exceed seats offered. |
| NFR5 | Maintainability | The main booking and payment flow is covered by automated tests, and the data model stores the country on each airport and the currency on each flight. |
