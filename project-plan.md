# FlightShare: Project Plan

**Course:** Software Engineering for Robotics (SwE4R), Fall 2026, Prof. ESSAID Meryam
**Duration:** September 28 to December 2, 2026 (final presentation)
**Product:** see [concept.md](concept.md)

## 1. Team

| Who | Role | Main tasks |
|-----|------|------------|
| Fleur | Project manager, configuration manager | Plan, coordination, Git and releases, documentation, testing |
| Anaïs | Analysis and testing | Feasibility, requirements, test plan and testing |
| Antoine | Design and front-end | Architecture, interfaces, front-end |
| Mathis | Back-end | Environment, back-end, pricing, payment, integration |

Tools: GitHub, VS Code, Git, React, Node.js. Cost: **0 €**. Other services are chosen in the design phase, free tiers first.

## 2. Plan by milestone

Everyone takes part in A1, A4, A18 and A19. A17 (versions and releases, Fleur) runs through the whole project.

### M1 - Project Selection (Oct 4, done)

| ID | Activity | Who | After | Dates |
|----|----------|-----|-------|-------|
| A1 | Select project topic | All | - | Sep 28 - Oct 4 |
| A2 | Define project scope | Fleur | A1 | Oct 4 |

### M2 - Project Planning (Oct 28, in progress)

| ID | Activity | Who | After | Dates |
|----|----------|-----|-------|-------|
| A3 | Conduct feasibility study | Anaïs | A1 | Oct 5 - 11 |
| A4 | Identify project risks | All | A2, A3 | Oct 12 - 18 |
| A5 | Prepare initial project plan | Fleur | A2, A3, A4 | Oct 19 - 28 |

### M3 - Software Requirements (Nov 4)

| ID | Activity | Who | After | Dates |
|----|----------|-----|-------|-------|
| A6 | Gather user requirements | Anaïs, Fleur | A2 | Oct 29 - Nov 4 |
| A7 | Analyze and prioritize requirements | Anaïs, Fleur | A6 | Nov 4 |

### M4 - Software Design (Nov 11)

| ID | Activity | Who | After | Dates |
|----|----------|-----|-------|-------|
| A8 | Design system architecture | Antoine | A7 | Nov 5 - 11 |
| A9 | Design modules and interfaces | Antoine | A8 | Nov 9 - 11 |
| A10 | Prepare development environment | Mathis | A8 | Nov 10 - 11 |

### M5 - Initial Implementation (Nov 18)

| ID | Activity | Who | After | Dates |
|----|----------|-----|-------|-------|
| A11 | Implement main functions | Mathis (back-end), Antoine (front-end) | A9, A10 | Nov 12 - 18 |
| A12 | Review coding standards | Mathis, Antoine (cross-review) | A11 | Nov 18 |
| A13 | Integrate software modules | Mathis, Antoine | A11, A12 | Nov 18 |

### M6 - Testing (Nov 25)

| ID | Activity | Who | After | Dates |
|----|----------|-----|-------|-------|
| A14 | Prepare test scenarios and cases | Anaïs | A7, A9 | Nov 19 - 20 |
| A15 | Conduct software testing | Anaïs, Fleur | A13, A14 | Nov 19 - 25 |

### M7 - Final Working Version (Dec 2)

| ID | Activity | Who | After | Dates |
|----|----------|-----|-------|-------|
| A16 | Correct defects | Mathis, Antoine | A15 | Nov 26 - 27 |
| A18 | Prepare documentation and presentation | All | A16 | Nov 28 - 30 |
| A19 | Demonstrate initial software version | All | A17, A18 | Dec 2 |

## 3. Deliverables

| Milestone | Deliverables |
|-----------|--------------|
| M1 | Approved topic, scope statement |
| M2 | Feasibility report, risk register, initial project plan |
| M3 | Approved requirements |
| M4 | Architecture diagram, detailed design, configured environment |
| M5 | Working and integrated software, reviewed source code |
| M6 | Test plan, test results |
| M7 | Updated software, final documents and slides, demo |

## 4. Risks

| Risk | Probability | Impact | Mitigation | Owner |
|------|-------------|--------|------------|-------|
| Legal rules prevent sharing private flights as planned | Medium | High | Check the regulation early (A3); adapt the model if needed | Anaïs |
| Pilot licence verification is harder than expected | High | Medium | Start with manual checks; automatic checks are out of scope | Anaïs |
| No reliable fuel price source | Medium | Medium | Fixed fuel price input in the first version, updated by hand | Fleur |
| Stripe Connect setup takes longer than planned | Medium | Medium | Single payment in test mode first; payouts later | Mathis |
| Scope grows beyond the In Scope list | Medium | High | Check every new feature against the Scope section | Fleur |
| Team member absence near the deadline | Medium | High | Clear task split; weekly check-in | Fleur |
| Development load too high on Mathis | Medium | Medium | Front-end goes to Antoine; testing goes to Anaïs and Fleur | Fleur |
| Coding difficulties with the chosen stack | Medium | Medium | Learn the basics in week 1 of implementation; ask for help early | Mathis |
| Version-control conflicts | Low | Medium | One branch per task; pull requests; protected `main` | Fleur |
| Airport dataset licence does not allow the use | Low | Low | Check the licence before loading the data | Mathis |

## 5. Gantt Chart

```mermaid
gantt
    title FlightShare project plan (Sep 28 – Dec 2, 2026)
    dateFormat YYYY-MM-DD
    axisFormat %b %d

    section Planning
    A1 Select topic            :a1, 2026-09-28, 1d
    A2 Define scope            :a2, after a1, 1d
    A3 Feasibility study       :a3, after a1, 2d
    A4 Identify risks          :a4, 2026-10-12, 1d
    A5 Initial project plan    :a5, 2026-10-19, 10d

    section Requirements and design
    A6 Gather requirements     :a6, 2026-10-29, 3d
    A7 Analyze requirements    :a7, after a6, 2d
    A8 System architecture     :a8, 2026-11-05, 3d
    A9 Modules and interfaces  :a9, after a8, 2d
    A10 Dev environment        :a10, after a8, 1d

    section Implementation and testing
    A11 Implement functions    :a11, 2026-11-12, 5d
    A12 Review standards       :a12, after a11, 1d
    A13 Integrate modules      :a13, after a12, 2d
    A14 Test scenarios         :a14, 2026-11-19, 2d
    A15 Conduct testing        :a15, after a14, 3d
    A16 Correct defects        :a16, 2026-11-26, 2d

    section Delivery
    A18 Documentation and slides :a18, 2026-11-28, 2d
    A19 Demo initial version     :a19, 2026-12-02, 1d
```

## 6. Feasibility Study

| Aspect | Assessment | Verdict |
|--------|-----------|---------|
| **Technical** | React and Node.js are standard, well documented and validated by the team. The hardest parts are the payment flow and the price calculation. Both are reduced for the first version: payment in test mode, a fixed fuel price entered by hand, airport list from an open dataset. | Feasible |
| **Time** | 10 weeks in total (Sep 28 - Dec 2), but only about 2 weeks for implementation (Nov 12 - 25) and 1 week for testing. The scope must stay limited to the In Scope list of [concept.md](concept.md). | Tight |
| **Economic** | Cost is **0 €**: free tools (GitHub, VS Code, React, Node.js) and, later, free tiers and test modes. No real money moves in the first version. The commission level and who receives it are still undecided, but this does not block the demo. | Feasible |
| **Operational** | Two kinds of users: clients and pilots. Sharing private flights depends on aviation rules (passenger transport, licences, insurance) to check with the French authority. Pilot licences are checked by hand in the first version. Real operation (real payments, insurance, other countries) is out of scope. | To verify (legal) |
| **Resource** | 4 students with clear roles (see Team). Mathis carries the back-end, which is the main load, so Antoine takes the front-end and Anaïs and Fleur take testing. No budget, only free services. | Feasible, with a risk on workload |

**Conclusion:** the project is feasible as a limited first version. The legal check and the fuel price source must be settled before the design is frozen (milestone 4).

## 7. Baseline

Once the team validates this plan, tag the commit so the baseline is fixed:

```bash
git tag -a baseline-v1 -m "Baseline project plan"
git push origin baseline-v1
```
