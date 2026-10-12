# FlightShare: Software Project Plan

**Course:** Software Engineering for Robotics (SwE4R), Fall 2026, Prof. ESSAID Meryam
**Project name:** FlightShare
**Start date:** September 28, 2026
**Finish date:** December 2, 2026 (final presentation week)
**Status:** Baseline to be tagged once validated by the team

The product itself is described in [concept.md](concept.md). This file covers the plan: tasks, dates, dependencies, resources, risks and the Gantt chart.

## 1. Milestones

| # | Milestone | Deadline | Status |
|---|-----------|----------|--------|
| 1 | Project Selection | Sep 28 – Oct 4 | Done |
| 2 | Project Planning | Oct 28 | In progress |
| 3 | Software Requirements | Nov 4 | Planned |
| 4 | Software Design | Nov 11 | Planned |
| 5 | Initial Implementation | Nov 18 | Planned |
| 6 | Testing | Nov 25 | Planned |
| 7 | Final Working Version | Dec 2 | Planned |

## 2. Project Calendar

| Period | Main work | Expected output | Dependency |
|--------|-----------|-----------------|------------|
| Sep 28 – Oct 4 | Select project and define initial scope | Topic, objectives, team roles, initial scope | None |
| Oct 5 – Oct 11 | Feasibility study | Technical, time, economic, operational and resource feasibility | Project selection |
| Oct 12 – Oct 18 | Identify risks and refine scope | Risk register, updated scope | Feasibility study |
| Oct 19 – Oct 28 | Prepare initial project plan | Activities, resources, dependencies, milestones, Gantt chart | Scope and risk analysis |
| Oct 29 – Nov 4 | Requirements gathering and analysis | User, functional and non-functional requirements, use cases | Initial project plan |
| Nov 5 – Nov 11 | Configuration and design | Architecture, module and interface design, technology selection | Approved requirements |
| Nov 12 – Nov 18 | Implementation and coding standards | Source structure, coding-standard document, first functions | Completed design |
| Nov 19 – Nov 25 | Testing and quality assurance | Test scenarios, cases, expected and actual results, defect report | Implemented functions |
| Nov 26 – Dec 1 | Maintenance, version control, defect correction, final preparation | Updated software, Git history, fixed defects, documentation, slides | Testing results |
| Dec 2 | Final presentation | Working software, project plan, demo, team presentation | All previous tasks |

## 3. Activity List With Dependencies

| ID | Activity | Duration | Dependency | Assigned resource | Deliverable | Milestone |
|----|----------|----------|------------|-------------------|-------------|-----------|
| A1 | Select project topic | 1 day | None | All team members | Approved topic | 1 |
| A2 | Define project scope | 1 day | A1 | Project manager | Scope statement | 1 |
| A3 | Conduct feasibility study | 2 days | A1 | Analysis team | Feasibility report | 2 |
| A4 | Identify project risks | 1 day | A2, A3 | All team members | Risk register | 2 |
| A5 | Prepare initial project plan | 2 days | A2, A3, A4 | Project manager | Initial project plan | 2 |
| A6 | Gather user requirements | 3 days | A2 | Anaïs, Fleur | Requirements list | 3 |
| A7 | Analyze and prioritize requirements | 2 days | A6 | Anaïs, Fleur | Approved requirements | 3 |
| A8 | Design system architecture | 3 days | A7 | Design team | Architecture diagram | 4 |
| A9 | Design modules and interfaces | 2 days | A8 | Design team | Detailed design | 4 |
| A10 | Prepare development environment | 1 day | A8 | Mathis | Configured environment | 4 |
| A11 | Implement main functions | 5 days | A9, A10 | Mathis (back-end, pricing, payment), Antoine (front-end) | Working functions | 5 |
| A12 | Review coding standards | 1 day | A11 | Mathis and Antoine (cross-review) | Reviewed source code | 5 |
| A13 | Integrate software modules | 2 days | A11, A12 | Mathis, Antoine | Integrated software | 5 |
| A14 | Prepare test scenarios and cases | 2 days | A7, A9 | Anaïs | Test plan | 6 |
| A15 | Conduct software testing | 3 days | A13, A14 | Anaïs, Fleur | Test results | 6 |
| A16 | Correct defects | 2 days | A15 | Mathis, Antoine | Updated software | 7 |
| A17 | Manage versions and releases | Continuous | A10 | Configuration manager | Git repository and version history | Continuous |
| A18 | Prepare documentation and presentation | 2 days | A16 | All team members | Final documents and slides | 7 |
| A19 | Demonstrate initial software version | 1 day | A17, A18 | All team members | Initial working software | 7 |

## 4. Resources

| Resource | Type | Who | Responsibilities | Rate / cost |
|----------|------|-----|------------------|-------------|
| Project manager | Human | Fleur | Scope, plan, milestones, coordination | Student time, no cost |
| Analysis and requirements team | Human | Anaïs, with Fleur | Feasibility study, requirements | Student time, no cost |
| Design team | Human | Antoine, with Mathis | Architecture, interfaces | Student time, no cost |
| Development team | Human | Mathis (back-end, payment), Antoine (front-end) | Implementation, defect correction | Student time, no cost |
| Testing team | Human | Anaïs (lead), Fleur | Test scenarios, testing | Student time, no cost |
| Configuration manager | Human | Fleur (proposed, to confirm) | Git repository, releases | Student time, no cost |
| GitHub | Software | All | Code, issues, milestones, pull requests | Free |
| VS Code, Git | Software | All | Development | Free |
| React, Node.js | Software | Development team | Front-end and back-end | Free, open source |

Total estimated cost: **0 €**, using free tools. Other services will be chosen in the design phase, free tiers first. Paid services are out of scope (see [concept.md](concept.md)).

## 5. Risks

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

## 6. Gantt Chart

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

## 7. Feasibility Study

| Aspect | Assessment | Status |
|--------|-----------|--------|
| Technical | React and Node.js are standard and well documented. A booking and payment flow is achievable in the time available if the scope stays limited. | Feasible |
| Data | Airport data is available as an open dataset. Fuel price source is not yet found. | Partly open |
| Legal | Rules for sharing private flights (passenger transport, pilot licences, insurance) must be checked with the French aviation authority. | To verify |
| Economic | Price is computed from real costs and a small commission is taken. Commission level and who receives it are not yet decided. | To decide |
| Schedule | About 7 weeks from October 11 to December 2. Feasible only with the scope limited to the In Scope list. | Tight |

Conclusion: the project is feasible as a limited first version. The legal and fuel-price points must be checked before the design is frozen.

## 8. Baseline

Once the team validates this plan, tag the commit so the baseline is fixed:

```bash
git tag -a baseline-v1 -m "Baseline project plan"
git push origin baseline-v1
```
