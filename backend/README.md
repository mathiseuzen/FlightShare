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

## Demo data

Password `password123` for every account.

| Account | Role | Name |
|---------|------|------|
| `pilot@flightshare.test` | pilot, licence verified | Paul Pilot, Robin DR400 F-GDEM |
| `client@flightshare.test` | client | Claire Client |
| `client2@flightshare.test` | client | Carl Client |
| `admin@flightshare.test` | admin | Ada Admin |

The login page has one-click buttons for `client`, `pilot` and `admin` only; type `client2` by hand.

Seeded flights (dates counted from the day of the seed):

| Flight | Pilot | Seats | Departure |
|--------|-------|-------|-----------|
| LFPN Toussus-le-Noble to LFMN Nice | Paul | 3 | in 7 days |
| LFPN Toussus-le-Noble to LFLL Lyon | Paul | 2 | in 10 days |
| LFRS Nantes to LFBD Bordeaux | Paul | 3 | in 5 days |

Two `pending` requests of 2 seats each wait on the Nice flight (Claire and Carl): approving one leaves 1 seat, so the other cannot be approved.

To make searches find flights to almost any French airport, run `npm run db:simulate -- wide` (see Scripts). The `db-filler` agent (`.claude/agents/db-filler.md`) does this kind of filling.

The seed creates flights and requests only when the database has no flight. To start again from this data: `npx prisma migrate reset` in `backend/` (deletes everything in `prisma/dev.db`).

### Demo script (seat requests)

1. Log in as `client@flightshare.test`, search flights to `LFMN`, open the Nice flight: 3 seats left.
2. Request 1 seat ("Send request"). It shows as pending in My bookings.
3. Log in as `pilot@flightshare.test`, open Requests: three pending requests on the Nice flight (2 + 2 + 1 seats).
4. Approve one 2-seat request: 1 seat left.
5. Approve the other 2-seat request: refused, only 1 seat left (`409 SEATS_UNAVAILABLE`). The flight is never overbooked.
6. Optional: as the client, cancel the approved request in My bookings; its seats are free again.
7. Optional, needs the Stripe setup below: as the client, click "Pay" on an approved request, pay with the test card. Back in My bookings the request shows as paid (the API asks Stripe directly); a paid request counts in the seats. Cancelling it refunds it in full.

### Payment (Stripe test mode)

Payment after approval is a proposal, see [status.md](../docs/status.md#decided). Test mode only: the code refuses any key that is not `sk_test_`.

Variables in `backend/.env` (never committed):

| Variable | Value | Note |
|----------|-------|------|
| `STRIPE_SECRET_KEY` | `sk_test_...` from the Stripe dashboard, test mode | Required for payment and refunds |
| `STRIPE_WEBHOOK_SECRET` | `whsec_...` printed by `stripe listen` | Optional for local tests: needed only for the webhook backup |
| `APP_URL` | default `http://localhost:5173` | Where Stripe sends the client back after Checkout |

Steps, with the API running (`npm run dev`):

1. Install the Stripe CLI and log in to your test account: `stripe login`.
2. Optional, the webhook is the backup for a client who does not come back from Checkout. In a second terminal: `stripe listen --forward-to localhost:3000/api/webhooks/stripe`. It prints a `whsec_...` secret: put it in `STRIPE_WEBHOOK_SECRET`, then restart the API.
3. Pay with the test card `4242 4242 4242 4242`, any future date, any CVC.

Without `stripe listen`, the return from Checkout still marks the request `paid`: My bookings calls `POST /api/bookings/:id/payment/sync`, which asks Stripe. Only a payment whose client never comes back stays `approved` until the webhook arrives.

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
| `npm run db:simulate -- wide` | Adds 3 free flights (4 seats, no booking) on every pair of 36 major French airports, from the demo pilot's aircraft F-GDEM. Idempotent. Lets a client search any pair |
| `npm run db:fill` | Adds flights for the demo (`fill-flights.ts`). Only touches flights without any request, but it adds flights, so do not run it when the flights must stay 100% free |

## Code map

| Path | Content |
|------|---------|
| `src/app.ts` | Express app and route list |
| `src/routes/` | One file per resource: `auth` (sign-up, login), `admin` (licence check), `airports`, `aircraft`, `flights`, `bookings` (seat requests), `payments` (Stripe Checkout, webhook) |
| `src/stripe.ts` | Stripe client (test keys only) and the return URL |
| `src/bookings.ts` | Seats taken per flight (approved requests only) |
| `src/auth.ts` | Sessions and the role check (`requireRole`) |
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
- `start.bat` at the repo root starts the back-end and the front-end, and opens the app at http://localhost:5173.
- Prisma 6 and Vitest 3 are used on purpose: Prisma 7 needs an extra SQLite driver setup, and Vitest 5 does not start with this CommonJS project.
- Airports come from `prisma/airports-fr.csv`, loaded by `npm run db:seed`. To refresh it, download `airports.csv` from https://davidmegginson.github.io/ourairports-data/airports.csv and keep the rows with `iso_country` FR, `type` small, medium or large airport, and a 4-letter `ident`, as `code,name,city,latitude,longitude` (city is the first part of `municipality`, then fix the city of LFPG and LFPO to `Paris`, the source cuts it at the comma inside its parentheses).
