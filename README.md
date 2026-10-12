# FlightShare

FlightShare is a web app for **sharing private flights** in France, like BlaBlaCar but for private aviation. A licensed pilot offers a flight, clients join it, and the passengers split the cost. The price is calculated from real costs (distance, fuel, aircraft consumption), so it stays fair.

Course project (SwE4R, Fall 2026). Start: September 28, 2026. First working version and final presentation: **December 2, 2026**.

## How it works

1. A **pilot** signs up with a licence number and publishes a flight (route, date, aircraft, seats).
2. A **client** signs up, enters a destination, and the app finds the departure airport from their location.
3. The client picks a flight, books seats and pays their share (test mode). The pilot is paid minus a small commission.

## Where we are (October 12, 2026)

| Milestone | Deadline | Status |
|-----------|----------|--------|
| 1. Project Selection | Oct 4 | Done: topic and scope defined |
| 2. Project Planning | Oct 28 | **In progress**: feasibility study done, risk analysis started, project plan drafted |
| 3. Software Requirements | Nov 4 | Next: requirements are drafted in the SRS |
| 4. Software Design | Nov 11 | Planned |
| 5. Initial Implementation | Nov 18 | Planned |
| 6. Testing | Nov 25 | Planned |
| 7. Final Working Version | Dec 2 | Planned |

Tasks are tracked as [GitHub issues](../../issues) (A1 to A19), grouped by [milestone](../../milestones).

## Documentation

| File | What it contains |
|------|------------------|
| [srs.md](srs.md) | Short SRS: overview, scope, feasibility study, functional and non-functional requirements |
| [concept.md](concept.md) | The product in depth: goals, workflows, pricing, platform, open questions |
| [project-plan.md](project-plan.md) | The plan: team, activities by milestone, deliverables, risks, Gantt chart |

## Team

| Member | Role |
|--------|------|
| **FLEUR** | Project manager, Git and releases |
| **ANAIS** | Analysis, requirements and testing |
| **ANTOINE** | Design and front-end |
| **MATHIS** | Back-end |

Tech stack validated so far: **React** (front-end) and **Node.js** (back-end). Other tools are chosen in the design phase.

## Contributing

`main` is the working version of the project. Nobody pushes directly to `main`: every change goes through a branch and a pull request.

### First time: get the project

1. Accept the GitHub invitation sent by email.
2. Install [Git](https://git-scm.com/downloads) and clone the repository:

   ```bash
   git clone https://github.com/matzer667/FlightShare.git
   cd FlightShare
   ```

### For each task

1. Update your local `main` before starting:

   ```bash
   git checkout main
   git pull
   ```

2. Create a branch named after your task:

   ```bash
   git checkout -b feature/short-task-name
   ```

3. Make your changes, then commit them with a short, clear message:

   ```bash
   git add .
   git commit -m "Add airport search to the client page"
   ```

4. Push your branch to GitHub:

   ```bash
   git push -u origin feature/short-task-name
   ```

5. On GitHub, open a **Pull Request** from your branch into `main`. Describe what you changed and what the reviewer should check.
6. The repository owner reviews the pull request and merges it on GitHub. Only the owner can push to `main`. Once it is merged, update your local copy with `git checkout main` and `git pull`.

### Rules

- One branch per task. Keep branches small and focused.
- Write commit messages that say what changed, in English.
- Never push directly to `main`: the branch is protected, so only the owner can write to it, and only through merged pull requests.
- Update `concept.md` when a decision changes the product, the scope or the stack, and `project-plan.md` when it changes the plan.
