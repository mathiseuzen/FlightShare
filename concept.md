# FlightShare

## Overview

FlightShare is a website (possibly later an application) for **sharing private flights**, similar to BlaBlaCar but for private aviation in France.

A client enters a destination and joins a private flight that a licensed pilot has already offered. Passengers split the cost, so each one pays less than they would alone.

## Goals

- Let several passengers share the cost of a private flight.
- Make private flights cheaper for individual travellers.
- Keep prices fair by calculating them from objective costs, not set arbitrarily.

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

## Open Questions

- [ ] Choose the API for flight and airport data (list of all airports in the country, flight offers).
- [ ] Define how the pilot licence is verified. Automatic validation needs a reliable source, and in practice it may need a manual check.
- [ ] Define the price formula in detail (fuel, consumption, fees, insurance) and where fuel prices come from.
- [ ] Confirm who takes the commission (platform or pilot) and how much.
- [ ] Define the payment flow: when the client pays, when the pilot is paid, and what happens if a flight is cancelled.
- [ ] Define how the device location is used and how the user gives permission for it.
- [ ] Design the user interface (to be confirmed).
- [ ] Check the legal and regulatory framework for sharing private flights in France (passenger transport rules, aviation authority requirements).
- [ ] Choose the technology stack (website or application, languages, frameworks).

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
