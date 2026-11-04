# FlightShare back-end

Node.js, Express, TypeScript, Prisma with SQLite. Runs locally, no hosting. Routes are described in [docs/api.md](../docs/api.md).

Node.js has no virtual environment like Python. `npm install` puts the dependencies in `node_modules/`, inside this folder.

## First run

Requires Node.js 20 or newer.

```bash
cd backend
npm install
cp .env.example .env
npm run db:migrate     # creates prisma/dev.db and fills it with demo data
npm run dev            # http://localhost:3000/api/health
```

Demo accounts (password `password123`): `pilot@flightshare.test`, `client@flightshare.test`, `admin@flightshare.test`. The seed also loads the 428 French airports of `prisma/airports-fr.csv`, one aircraft and one flight from Toussus-le-Noble (LFPN) to Nice (LFMN).

## Scripts

| Command | What it does |
|---------|--------------|
| `npm run dev` | Starts the API and restarts on file change |
| `npm test` | Runs the tests on a separate database (`prisma/test.db`) |
| `npm run build` | Compiles TypeScript to `dist/` |
| `npm start` | Runs the compiled build |
| `npm run db:migrate` | Applies Prisma migrations to the local database |
| `npm run db:seed` | Adds the demo data again |
| `npm run db:studio` | Opens a browser view of the database |

## Code map

| Path | Content |
|------|---------|
| `src/app.ts` | Express app and route list |
| `src/routes/` | One file per resource: `auth` (sign-up, login), `admin` (licence check), `airports`, `aircraft`, `flights` |
| `src/auth.ts` | Sessions and the role check (`requireRole`) |
| `src/password.ts` | Password hashing (scrypt) |
| `src/db.ts` | Prisma client |
| `src/server.ts` | Starts the server (`PORT`) |
| `src/pricing.ts` | Distance, suggested price and ±30% range (FR4) |
| `src/http.ts` | Error format and input checks |
| `prisma/schema.prisma` | Data model |
| `prisma/seed.ts` | Demo data |
| `test/` | Vitest and Supertest tests |

## Try it by hand

```bash
curl -c cookies.txt -H "Content-Type: application/json" \
  -d '{"email":"client@flightshare.test","password":"password123"}' \
  http://localhost:3000/api/auth/login
curl -b cookies.txt "http://localhost:3000/api/flights?destination=LFMN"
```

## Notes

- `prisma/dev.db` and `prisma/test.db` are ignored by Git. Each team member has their own.
- Sessions are kept in memory: restarting the server logs everyone out.
- `GET /mvp` serves `frontend/mvp.html`, a temporary plain test page with one form per route. `start.bat` at the repo root starts the back-end and the front-end, and opens the app at http://localhost:5173 (the test page stays at http://localhost:3000/mvp).
- Prisma 6 and Vitest 3 are used on purpose: Prisma 7 needs an extra SQLite driver setup, and Vitest 5 does not start with this CommonJS project.
- Airports come from `prisma/airports-fr.csv`, loaded by `npm run db:seed`. To refresh it, download `airports.csv` from https://davidmegginson.github.io/ourairports-data/airports.csv and keep the rows with `iso_country` FR, `type` small, medium or large airport, and a 4-letter `ident`, as `code,name,city,latitude,longitude` (city is the first part of `municipality`).
