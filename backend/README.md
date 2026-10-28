# FlightShare back-end

Node.js, Express, TypeScript, Prisma with SQLite. Runs locally, no hosting.

Node.js has no virtual environment like Python. `npm install` puts the dependencies in `node_modules/`, inside this folder.

## First run

Requires Node.js 20 or newer.

```bash
cd backend
npm install
cp .env.example .env
npm run db:migrate     # creates prisma/dev.db (empty for now)
npm run dev            # http://localhost:3000/api/health
```

## Scripts

| Command | What it does |
|---------|--------------|
| `npm run dev` | Starts the API and restarts on file change |
| `npm run build` | Compiles TypeScript to `dist/` |
| `npm start` | Runs the compiled build |
| `npm run db:migrate` | Applies Prisma migrations to the local database |
| `npm run db:studio` | Opens a browser view of the database |

## Notes

- The database file `prisma/dev.db` is ignored by Git. Each team member has their own.
- Prisma 6 is used on purpose: Prisma 7 needs an extra driver setup for SQLite.
