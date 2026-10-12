# FlightShare

FlightShare is a platform for **sharing private flights** in France, similar to BlaBlaCar but for private aviation.

Clients enter a destination and join a flight offered by a licensed pilot. Passengers split the cost, so each one pays less than they would alone. Prices are calculated from real costs (distance, fuel, aircraft consumption), so they stay fair.

## Documentation

- [concept.md](concept.md): the product in depth: goals, scope, client and pilot workflows, pricing, platform and open questions.
- [srs.md](srs.md): short SRS: overview, scope, feasibility study, functional and non-functional requirements.
- [project-plan.md](project-plan.md): the plan: milestones, activities, resources, risks and Gantt chart.

## Status

Early stage. The project is in the requirements and design phase. The first working version is due **December 2, 2026**.

## Team

| Member | Role |
|--------|------|
| **ANAIS** | Analysis team |
| **FLEUR** | Project manager |
| **MATHIS** | Development and testing |
| **ANTOINE** | Design |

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
