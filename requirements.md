# FlightShare: Requirements

Draft for milestone 3 (Software Requirements). The functional requirements follow the In Scope list of [concept.md](concept.md). The targets in the non-functional requirements are proposals to validate with the team.

## Functional requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| FR1 | A user can sign up and log in as a **client** or as a **pilot**. A pilot gives a licence number at sign-up. | Must |
| FR2 | A pilot can publish a flight with the route, the date, the aircraft and the number of available seats. | Must |
| FR3 | A client can search flights by destination. The departure airport is found from the device location (with the user's permission). | Must |
| FR4 | The platform calculates the price of a flight from the distance, the fuel price and the aircraft consumption, and divides it by the number of passengers. A pilot cannot set the price freely. | Must |
| FR5 | A client can book one or more seats and pay their share online (test mode). The pilot receives the payment minus the platform commission. | Must |

## Non-functional requirements

| ID | Category | Requirement |
|----|----------|-------------|
| NFR1 | Usability | The app works on a phone and on a desktop (responsive layout) and can be installed as a PWA. |
| NFR2 | Performance | A flight search returns its results in under 3 seconds in normal use. |
| NFR3 | Security | Passwords are stored hashed, all traffic uses HTTPS, and each role only reaches its own features (a client cannot publish a flight). Card details are never stored by the platform. |
| NFR4 | Reliability | A seat cannot be booked twice: the number of booked seats never exceeds the seats offered. |
| NFR5 | Maintainability | The main booking and payment flow is covered by automated tests, and the data model stores the country on each airport and the currency on each flight, so other countries can be added later. |
