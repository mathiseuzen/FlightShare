# FlightShare: UML design report

UML Team Activity, SwE4R, Fall 2026, Prof. Essaid Meryam. Deadline: November 7, 2026.

| | |
|---|---|
| Team number | _to fill_ |
| Members | _to fill_ |
| Project | **FlightShare**, a web platform where private pilots publish flights and clients book a seat and share the fuel cost |
| Requirements | [srs.md](../../srs.md) (FR1 to FR17, NFR1 to NFR8) |
| Source files | The `.puml` files in this folder. Images are exported from them with PlantUML |

## About the project

A pilot publishes a flight with a departure time, an aircraft and a number of seats. The platform suggests a price per passenger from the fuel cost (FR4). A client searches by destination, holds seats for 15 minutes, pays in Stripe test mode, and the pilot is paid when the flight ends (FR5, FR11 to FR17). An admin checks pilot licences by hand (FR1). The app runs locally, with no hosting.

The back-end (Node.js, Express, TypeScript, Prisma, SQLite) already implements accounts, licence checks, airports, aircraft, price quote, flight publication and search. Bookings, payments and payouts are designed here and not built yet. Elements not built are marked with the stereotype «planned», defined in the profile (diagram 5).

## 1. Class diagram

![Class diagram](01-class.png)

Shows the main classes with their attributes, methods and relations. Pilot, Client and Admin specialise User, which matches the `role` column of the database. Services (PricingService, AirportService, BookingService, PaymentService) hold the business rules so that entities stay plain data.

Design decisions:
- A Booking copies the flight price at creation (`priceCents`, FR15), so later changes never alter an existing booking.
- `Flight.seatsLeft()` is computed from held and confirmed bookings, not stored. This avoids a counter that could drift (NFR4).
- Booking status and refund status are two separate enumerations (FR14).
- The currency is stored on the flight and the country on the airport (NFR5).

## 2. Object diagram

![Object diagram](02-object.png)

A snapshot on 12 November 2026 at 10:05: pilot Paul flies his Robin DR400 F-GDEM from Toussus-le-Noble (LFPN) to Nice (LFMN), and Claire holds 2 of the 3 seats. The values come from the seed data (689 km, 7947 cents per passenger). Each object is an instance of a class of diagram 1. The two held seats explain `seatsLeft() = 1`, and the payment is authorized but not captured, because the booking is still *held* (diagram 8).

## 3. Component diagram

![Component diagram](03-component.png)

The web app only talks to the back-end through the REST interface `/api`. Inside, one router per resource (auth, airports, aircraft, flights, admin, bookings, webhook) uses shared modules: access control (sessions and roles, FR6), pricing, airport lookup, and data access through Prisma. Airport lookup calls airportdb.io and caches results in the database (FR8). Payment calls Stripe and receives its events on the webhook.

Design decisions: routers do not call the database or each other directly for business rules. The booking and payment logic sits in two services, so the seat hold and the Stripe calls can be tested without HTTP. This follows NFR8 (the API is separate from the front-end).

## 4. Deployment diagram

![Deployment diagram](04-deployment.png)

The user's browser runs the web app and reads the device position. In development the Vite server (port 5173) serves the page and forwards `/api` to the Node.js process (port 3000), which reads and writes the SQLite file. The API calls airportdb.io and Stripe over HTTPS. The card form talks to Stripe directly, so card data never reaches our server (NFR3). Stripe events reach a local machine through Stripe CLI forwarding. There is no hosting, so the same artifacts can later move to one server.

## 5. Profile diagram

![Profile diagram](05-profile.png)

The profile defines six stereotypes and the UML element each one extends: «Entity» and «Service» extend Class, «Router» extends Component, «ExternalSystem» extends Component and Actor, «UserRole» extends Actor, and «planned» extends Class and Component. «Entity» carries the table name, «Router» its base path and access role, «ExternalSystem» its protocol, and «planned» the milestone. The stereotypes are used in diagrams 1, 3, 4 and 6, so the vocabulary is the same everywhere.

## 6. Use case diagram

![Use case diagram](06-use-case.png)

Three user roles specialise a generic User: the client searches and books, the pilot manages aircraft and flights, the admin verifies licences and handles failed refunds (FR1 to FR17). airportdb.io and Stripe are external actors. «include» and «extend» show the shared steps: publishing a flight includes the price suggestion (FR4) and an airport lookup (FR8); using the device position extends choosing the departure airport (FR3); confirming arrival by position extends ending a flight (FR17).

## 7. Activity diagram

![Activity diagram](07-activity.png)

The workflow "a client books and pays seats", in three swimlanes (Client, Platform, Stripe). The seat check and the creation of the held booking happen in one database transaction. Payment can be retried up to 3 times while the hold is valid (FR13). The booking is confirmed only if the hold is still valid, in a conditional update followed by the capture (FR12). Every failure leads to the same exit: the authorization is cancelled, the booking expires, the seats are released, and nothing is charged.

## 8. State machine diagram

![State machine diagram](08-state-machine.png)

A booking has two independent regions (FR14). The booking status goes Held, then Confirmed, Expired or Cancelled, with the events and guards of FR11 to FR13: payment failures keep it Held while attempts remain below 3, a timeout or a capture failure expires it, and a cancelled booking never returns to Confirmed. The refund status goes from NotRequired to RefundPending, then Refunded or RefundFailed, and a failed refund is retried (an admin alert, S31, is raised).

## 9. Sequence diagram

![Sequence diagram](09-sequence.png)

The messages of one booking, in order: client, web app, API, database, Stripe. The seat check, the insertion of the held booking and the commit are one transaction (FR11). The payment is created as an authorization only, and the card details go from the browser to Stripe. Stripe's webhook is stored by event id first, so a duplicate is ignored (FR12). The conditional update then confirms the booking only if it is still held and the hold has not expired, and the capture follows. Otherwise the authorization is cancelled and the seats are released. The routes are the ones in [api.md](../api.md).

## How the diagrams relate

| Link | Diagrams |
|------|----------|
| The classes of diagram 1 are the types of the objects in 2 and the data handled by the components in 3. | 1, 2, 3 |
| The components of diagram 3 run on the nodes of diagram 4: routers and services in the Node.js process, the database as a file, airportdb.io and Stripe as external nodes. | 3, 4 |
| The profile (5) gives the stereotypes used on classes (1), components (3), nodes (4) and actors (6). | 5 with 1, 3, 4, 6 |
| Each use case (6) is realised by a workflow: "Book and pay seats" is the activity of diagram 7 and the message exchange of diagram 9. | 6, 7, 9 |
| The steps of the activity (7) and the messages of the sequence (9) are the same events that move a booking between the states of diagram 8. | 7, 8, 9 |
| The booking statuses of diagram 8 are the `BookingStatus` and `RefundStatus` enumerations of diagram 1 and the values in the object of diagram 2. | 1, 2, 8 |

## Not built yet

Bookings, payments, Stripe events, payouts and their services are design only (marked «planned»). The progress by feature is in [status.md](../status.md).
