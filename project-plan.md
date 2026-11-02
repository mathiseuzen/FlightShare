# FlightShare: Project Plan

Software Engineering for Robotics (SwE4R), Fall 2026. Final demo: **December 2, 2026**.

What we build is in [srs.md](srs.md). Tasks are GitHub issues, grouped by milestone.

## Team

| Who | Role |
|-----|------|
| Fleur | Project manager, Git and releases, documentation |
| Anaïs | Analysis, requirements, testing |
| Antoine | Architecture, design, front-end |
| Mathis | Back-end: pricing, payment, integration |

Tools: GitHub, VS Code. Cost: **0 €** (free tiers only).

## Milestones

| Milestone | Due | Status | Main output |
|-----------|-----|--------|-------------|
| M1 Topic selection | Oct 4 | Done | Topic and scope |
| M2 Planning | Oct 28 | In progress | Feasibility study, risks, this plan |
| M3 Requirements | Nov 4 | To do | Approved SRS |
| M4 Design | Nov 11 | To do | Architecture, interfaces, dev environment |
| M5 Implementation | Nov 18 | To do | Working, integrated software |
| M6 Testing | Nov 25 | To do | Test plan and results |
| M7 Final version | Dec 2 | To do | Final software, slides, demo |

The feasibility study is in [srs.md](srs.md), section 2.

## Main risks

| Risk | Impact | Mitigation | Owner |
|------|--------|------------|-------|
| Legal rules for sharing private flights block the model | High | Check the regulation before the design is frozen (M4) | Anaïs |
| Manual licence check by an admin is slow or skipped | Medium | Admins check pilots by hand (no public API, srs.md v0.11); keep the list short for the demo | Anaïs |
| No reliable fuel price source | Medium | Fuel price entered by hand in the first version | Fleur |
| Payments: double charge, overbooking or failed refund | High | Seats held before payment, event IDs, tests with simultaneous requests | Mathis |
| Scope grows beyond the list in the SRS | High | Check every new feature against the scope | Fleur |
| Team member absent near the deadline | High | Clear task split, weekly check-in | Fleur |
| Too much work on the back-end (Mathis) | Medium | Front-end to Antoine, testing to Anaïs and Fleur | Fleur |

## Baseline

When the team validates this plan, tag it so the baseline is fixed:

```bash
git tag -a baseline-v1 -m "Baseline project plan"
git push origin baseline-v1
```
