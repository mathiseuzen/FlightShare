# FlightShare: notes for Claude

Course project (SwE4R, Fall 2026). Not in production.

- Read [docs/status.md](docs/status.md) first: what is decided and what is still open.
- Requirements are in [srs.md](srs.md). Do not rewrite old change-log entries.
- Screen list is in [docs/design/screens.md](docs/design/screens.md). Wireframes and visual direction are in [docs/design/mockups.md](docs/design/mockups.md).
- Routes are in [docs/api.md](docs/api.md). Back-end and front-end both follow it.
- Back-end: `backend/` (Express, TypeScript, Prisma with SQLite). Front-end: `frontend/`, owned by Antoine.
- Test mode only: Stripe test, simulated payouts, no hosting.
- After every modification (code, route, schema, design, decision), launch the `doc-keeper` agent (`.claude/agents/doc-keeper.md`) before concluding, without waiting to be asked. Skip it only for pure questions that change nothing. It decides how much to write.
- Docs are in English. Talk to the user in French unless they ask otherwise.
- Work on a branch and open a pull request into `main`.
- Nobody except `mathiseuzen` pushes to `main`. Everyone else merges through a reviewed pull request. GitHub cannot enforce this on the free plan (private repository), so it is a team rule.
- Commit locally as often as needed. Push and open a pull request only for a complete feature, and ask before pushing a branch others may use.
