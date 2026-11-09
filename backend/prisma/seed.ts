import { PrismaClient } from "@prisma/client";
import { readFileSync } from "node:fs";
import path from "node:path";
import { hashPassword } from "../src/password";
import { distanceKm, fuelPriceCentsPerLitre, suggestPriceCents } from "../src/pricing";

// FR8: French airports from OurAirports (ourairports.com/data), filtered to airports with a 4-letter ICAO code.
// shortcut: the CSV is a snapshot, refresh it by hand (see backend/README.md) when airports change.
const AIRPORTS = readFileSync(path.join(__dirname, "airports-fr.csv"), "utf-8")
  .trim()
  .split(/\r?\n/)
  .slice(1)
  .map((line) => {
    // No empty field and no escaped quote in this file, so a quoted-or-plain match is enough.
    const [code, name, city, latitude, longitude] = line.match(/"[^"]*"|[^,]+/g)!.map((f) => f.replace(/^"|"$/g, ""));
    return { code, name, city, latitude: Number(latitude), longitude: Number(longitude) };
  });
const airport = (code: string) => AIRPORTS.find((a) => a.code === code)!;

// Demo accounts until sign-up exists. Password for all: password123
const USERS = [
  {
    email: "pilot@flightshare.test",
    name: "Paul Pilot",
    role: "pilot",
    licenceNumber: "FRA.FCL.PPL.0001",
    licenceType: "PPL",
    licenceExpiresAt: new Date("2030-01-01T00:00:00Z"),
    licenceStatus: "verified",
  },
  {
    email: "pilot2@flightshare.test",
    name: "Pia Pilot",
    role: "pilot",
    licenceNumber: "FRA.FCL.PPL.0002",
    licenceType: "PPL",
    licenceExpiresAt: new Date("2030-01-01T00:00:00Z"),
    licenceStatus: "verified",
  },
  { email: "client@flightshare.test", name: "Claire Client", role: "client" },
  { email: "client2@flightshare.test", name: "Carl Client", role: "client" },
  { email: "admin@flightshare.test", name: "Ada Admin", role: "admin" },
];

export async function seed(prisma: PrismaClient) {
  await prisma.$transaction(
    AIRPORTS.map((a) => prisma.airport.upsert({ where: { code: a.code }, update: a, create: a })),
  );
  for (const user of USERS) {
    await prisma.user.upsert({
      where: { email: user.email },
      update: user,
      create: { ...user, passwordHash: hashPassword("password123") },
    });
  }

  if (await prisma.flight.count()) return;
  const user = (email: string) => prisma.user.findUniqueOrThrow({ where: { email } });
  const [pilot, pilot2, client, client2] = await Promise.all(
    ["pilot", "pilot2", "client", "client2"].map((n) => user(`${n}@flightshare.test`)),
  );

  const dr400 = await prisma.aircraft.create({
    data: { pilotId: pilot.id, registration: "F-GDEM", model: "Robin DR400", cruiseSpeedKmh: 220, fuelBurnLitresPerHour: 35 },
  });
  const c172 = await prisma.aircraft.create({
    data: { pilotId: pilot2.id, registration: "F-HBCD", model: "Cessna 172", cruiseSpeedKmh: 200, fuelBurnLitresPerHour: 32 },
  });

  const flight = async (aircraft: typeof dr400, fromCode: string, toCode: string, days: number, seats: number) => {
    const [from, to] = [airport(fromCode), airport(toCode)];
    const distance = Math.round(distanceKm(from, to));
    const suggested = suggestPriceCents({
      distanceKm: distance,
      cruiseSpeedKmh: aircraft.cruiseSpeedKmh,
      fuelBurnLitresPerHour: aircraft.fuelBurnLitresPerHour,
      fuelPriceCentsPerLitre: fuelPriceCentsPerLitre(),
      seats,
    });
    return prisma.flight.create({
      data: {
        pilotId: aircraft.pilotId,
        aircraftId: aircraft.id,
        departureCode: from.code,
        destinationCode: to.code,
        departureAt: new Date(Date.now() + days * 24 * 3600 * 1000),
        seats,
        distanceKm: distance,
        suggestedPriceCents: suggested,
        priceCents: suggested,
      },
    });
  };
  // The first flight stays the only one to Nice: tests rely on it.
  const nice = await flight(dr400, "LFPN", "LFMN", 7, 3);
  await flight(dr400, "LFPN", "LFLL", 10, 2);
  await flight(c172, "LFRS", "LFBD", 5, 3);

  // Demo: 2 + 2 seats requested on a 3-seat flight. Approving one leaves too few seats for the other.
  for (const c of [client, client2]) {
    await prisma.booking.create({
      data: { flightId: nice.id, clientId: c.id, seats: 2, priceCents: nice.priceCents, currency: nice.currency },
    });
  }
}

if (require.main === module) {
  const prisma = new PrismaClient();
  seed(prisma)
    .then(() => console.log("Seed done"))
    .finally(() => prisma.$disconnect());
}
