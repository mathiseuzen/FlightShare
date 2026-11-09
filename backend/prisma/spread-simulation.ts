import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/password";

// Spreads the simulated data over several accounts, so it looks like a real platform:
// - simulated pilots (verified, with one aircraft each) post the simulated flights;
// - simulated clients make the simulated requests (approved and paid seats).
// Only simulated rows move. The demo flights of the seed and the payments made through Stripe stay as they are.
// Run once: npm run db:spread. Test mode only: the simulated accounts all use password123.

const prisma = new PrismaClient();

const PILOT_NAMES = ["Marc Lambert", "Sophie Girard", "Julien Moreau", "Camille Roux", "Thomas Petit", "Léa Fontaine"];
const CLIENT_NAMES = [
  "Emma Martin", "Lucas Bernard", "Chloé Dubois", "Hugo Thomas", "Manon Robert", "Nathan Richard", "Inès Durand", "Louis Leroy",
  "Jade Moreau", "Gabriel Simon", "Lola Laurent", "Arthur Michel", "Zoé Garcia", "Raphaël David", "Alice Bertrand", "Maël Roux",
  "Eva Vincent", "Tom Fournier", "Rose Morel", "Enzo Girard", "Mila Andre", "Paul Mercier", "Lina Blanc", "Adam Guerin",
  "Sarah Boyer", "Noah Garnier", "Anna Chevalier", "Théo Faure", "Clara Henry", "Liam Gautier",
];
const AIRCRAFT = [
  { model: "Robin DR400", cruiseSpeedKmh: 220, fuelBurnLitresPerHour: 35 },
  { model: "Cessna 172", cruiseSpeedKmh: 200, fuelBurnLitresPerHour: 32 },
  { model: "Piper PA-28", cruiseSpeedKmh: 210, fuelBurnLitresPerHour: 36 },
  { model: "Diamond DA40", cruiseSpeedKmh: 230, fuelBurnLitresPerHour: 28 },
  { model: "Cirrus SR20", cruiseSpeedKmh: 260, fuelBurnLitresPerHour: 38 },
  { model: "Tecnam P2008", cruiseSpeedKmh: 180, fuelBurnLitresPerHour: 24 },
];

let seed = 99;
const rand = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
const pick = <T>(xs: T[]): T => xs[Math.floor(rand() * xs.length)];

async function main() {
  const password = hashPassword("password123");
  const demoPilots = await prisma.user.findMany({ where: { email: { in: ["pilot@flightshare.test", "pilot2@flightshare.test"] } }, select: { id: true } });
  const demoClients = await prisma.user.findMany({ where: { email: { in: ["client@flightshare.test", "client2@flightshare.test"] } }, select: { id: true } });
  const demoPilotIds = demoPilots.map((u) => u.id);
  const demoFlightIds = (await prisma.flight.findMany({ where: { pilotId: { in: demoPilotIds }, id: { lte: 3 } }, select: { id: true } })).map((f) => f.id);

  // 1. Simulated pilots, each with one aircraft.
  const pilots = [];
  for (let i = 0; i < PILOT_NAMES.length; i++) {
    const user = await prisma.user.upsert({
      where: { email: `pilot${i + 3}@sim.flightshare.test` },
      update: {},
      create: {
        email: `pilot${i + 3}@sim.flightshare.test`,
        name: PILOT_NAMES[i],
        role: "pilot",
        passwordHash: password,
        licenceNumber: `SIM.FCL.PPL.${String(i + 1).padStart(4, "0")}`,
        licenceType: "PPL",
        licenceExpiresAt: new Date("2030-01-01T00:00:00Z"),
        licenceStatus: "verified",
      },
    });
    const plane = AIRCRAFT[i % AIRCRAFT.length];
    // Registration is not unique in the schema: look the aircraft up by pilot before creating it.
    const aircraft =
      (await prisma.aircraft.findFirst({ where: { pilotId: user.id } })) ??
      (await prisma.aircraft.create({
        data: { pilotId: user.id, registration: `F-SIM${i + 1}`, model: plane.model, cruiseSpeedKmh: plane.cruiseSpeedKmh, fuelBurnLitresPerHour: plane.fuelBurnLitresPerHour },
      }));
    pilots.push({ userId: user.id, aircraftId: aircraft.id });
  }

  // 2. Simulated clients.
  const clients: number[] = [];
  for (let i = 0; i < CLIENT_NAMES.length; i++) {
    const user = await prisma.user.upsert({
      where: { email: `client${i + 3}@sim.flightshare.test` },
      update: {},
      create: { email: `client${i + 3}@sim.flightshare.test`, name: CLIENT_NAMES[i], role: "client", passwordHash: password },
    });
    clients.push(user.id);
  }

  // 3. Move the simulated flights (all flights of the demo pilots except the seed's own) to the simulated pilots.
  const flights = await prisma.flight.findMany({ where: { pilotId: { in: demoPilotIds }, id: { notIn: demoFlightIds } }, select: { id: true } });
  for (const f of flights) {
    const p = pick(pilots);
    await prisma.flight.update({ where: { id: f.id }, data: { pilotId: p.userId, aircraftId: p.aircraftId } });
  }

  // 4. Move the simulated requests (no Stripe payment, seats chosen) to the simulated clients.
  const bookings = await prisma.booking.findMany({
    where: { clientId: { in: demoClients.map((u) => u.id) }, stripePaymentIntentId: null, seatNumbers: { not: null } },
    select: { id: true },
  });
  for (const b of bookings) {
    await prisma.booking.update({ where: { id: b.id }, data: { clientId: pick(clients) } });
  }

  console.log(`Moved ${flights.length} flights to ${pilots.length} simulated pilots, and ${bookings.length} requests to ${clients.length} simulated clients.`);
}

main()
  .catch((e) => {
    console.error(e.message ?? e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
