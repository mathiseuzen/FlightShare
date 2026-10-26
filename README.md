# FlightShare

FlightShare is a web app that connects licensed private pilots with passengers who want to share a flight. The price is calculated from real costs (distance, fuel, aircraft consumption) and split between the passengers. It runs in France, in test mode only.

## How it works

1. A **pilot** signs up with a licence number and publishes a flight (route, date, aircraft, seats).
2. A **client** searches by destination, books seats and pays their share.
3. The platform suggests a price per passenger. The pilot can adjust it by up to 30%.
4. When the flight is over, the pilot receives the full payment. There is no commission.
5. If the pilot cancels the flight, every client is refunded in full.

## Documentation

- [srs.md](srs.md): the full specification (requirements, rules, booking and payment lifecycle).
- Tasks and milestones: GitHub issues.

## Team

Fleur, Anaïs, Antoine and Mathis. Software Engineering for Robotics (SwE4R), Fall 2026. Final demo: December 2, 2026.

## Contributing

Work on a branch and open a pull request into `main`.
