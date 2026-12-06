# UML diagrams

UML Team Activity (SwE4R, Prof. Essaid Meryam). **Deadline: Saturday, November 7, 2026.** Requirements: [srs.md](../../srs.md). Routes: [api.md](../api.md). Data model: `backend/prisma/schema.prisma`.

## Format

[PlantUML](https://plantuml.com/), one `.puml` source file per diagram, plus the exported image (`.png` or `.svg`) next to it. The professor accepts PlantUML or Mermaid source files. We take PlantUML because Mermaid has no component, deployment, profile or use case diagram, and the activity diagram needs a workaround there. All nine must use correct UML notation.

GitHub does not draw `.puml` files, so export the image and commit both. Editing: the PlantUML extension in VS Code, or https://www.plantuml.com/plantuml (online, no install).

## The nine diagrams

Every diagram is about FlightShare. The explanations and the link between diagrams are in [report.md](report.md), which is the base of the PDF report.

| # | Diagram | File | What it shows for FlightShare | Status |
|---|---------|------|-------------------------------|--------|
| 1 | Class | `01-class` | Main classes, attributes, methods, relations (User, Aircraft, Flight, Airport, Booking, Payment...). Start from `schema.prisma` | done (draft) |
| 2 | Object | `02-object` | Instances at one moment: a pilot, an aircraft, a flight LFPN → LFMN, a held booking with its values | done (draft) |
| 3 | Component | `03-component` | Front-end, API routes, pricing, airport lookup, Stripe, database, with interfaces and dependencies | done (draft) |
| 4 | Deployment | `04-deployment` | Where each part runs: browser or phone, Node server, SQLite file, Stripe (test mode). No hosting: everything local | done (draft) |
| 5 | Profile | `05-profile` | Our stereotypes «Entity», «Service», «Router», «ExternalSystem», «UserRole», «planned», and the UML elements they extend | done (draft) |
| 6 | Use case | `06-use-case` | Actors client, pilot, admin, Stripe, and their functions (FR1 to FR17) | done (draft) |
| 7 | Activity | `07-activity` | One workflow with decisions, for example book and pay a seat (FR11 to FR13) | done (draft) |
| 8 | State machine | `08-state-machine` | Booking: held → confirmed / expired / cancelled, with events (payment, timeout, cancellation). Refund status separate (FR14) | done (draft) |
| 9 | Sequence | `09-sequence` | Messages in order, for example client → front-end → API → database → Stripe for a booking | done (draft) |

## Outdated against the code (2026-12-06)

The `.puml` files and PNGs above were drawn for the first design: a 15-minute seat hold, then payment, with a `held` booking. The code no longer does this (payment after approval, no hold, see [status.md](../status.md#decided)). **Do not use these files for the booking flow.** They are not redrawn here.

| # | Diagram | Against the code |
|---|---------|------------------|
| 01 | Class | Outdated: `held`, `holdExpiresAt`, `Payment`, `Payout`, `StripeEvent` are not in the schema |
| 02 | Object | Outdated: the example booking is `held`, with an authorized payment |
| 03 | Component | Outdated: bookings router, Stripe webhook and the booking and payment services are marked «planned» but are built |
| 06 | Use case | Partly outdated: "Book and pay seats (FR5, FR11 to FR13)" and its include "Pay by card" |
| 07 | Activity | Outdated: hold, authorization, capture and expiry |
| 08 | State machine | Outdated: `held`, `confirmed`, `expired` |
| 09 | Sequence | Outdated: hold, authorization, capture |
| 04, 05 | Deployment, profile | Mostly valid (see the report) |

Also outdated: `report.md` (the text base of the PDF report) still describes the hold flow.

The up-to-date versions are redrawn in TikZ in `report/report.tex`: architecture, booking states, sequence and data model in the body, deployment and use case in Appendix A. Table `tab:uml` there gives the same status per diagram.

## Consistency check before submission

- **Structural:** classes (1), objects (2), components (3) and deployment nodes (4) describe the same system. Every object in 2 is an instance of a class in 1.
- **Behavioural:** the use cases (6), the activity (7), the states (8) and the sequence (9) tell the same story. The workflow of 7 appears in 9; the states of 8 are the booking statuses in [screens.md](../design/screens.md#3-status-labels).
- **Names:** use the same names as the code and the SRS (`Flight`, `Booking`, `held`, `confirmed`...).
- **Not copied** from online examples. Diagrams show only what is in the SRS or in `docs/status.md`. Parts not built yet are fine, they are the design.

## Deliverables (by Nov 7)

| Deliverable | Content |
|-------------|---------|
| UML design report (PDF) | Team number and members, project title and short description, the nine diagrams, a short explanation of each, a short discussion of how they relate |
| Slides (PDF or PPTX) | 10-minute presentation with the nine diagrams: project, diagrams, how they form the design, design decisions |
| Source files | The `.puml` files in this folder |

The December prototype (early December) must show working code matching these diagrams. The back-end modules already follow the class and component diagrams, so keep the names aligned.
