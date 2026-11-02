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
  { email: "client@flightshare.test", name: "Claire Client", role: "client" },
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

  const pilot = await prisma.user.findUniqueOrThrow({ where: { email: "pilot@flightshare.test" } });
  if (await prisma.flight.count()) return;

  const aircraft = await prisma.aircraft.create({
    data: { pilotId: pilot.id, registration: "F-GDEM", model: "Robin DR400", cruiseSpeedKmh: 220, fuelBurnLitresPerHour: 35 },
  });
  const [from, to] = [airport("LFPN"), airport("LFMN")]; // Toussus-le-Noble to Nice
  const distance = Math.round(distanceKm(from, to));
  const seats = 3;
  const suggested = suggestPriceCents({
    distanceKm: distance,
    cruiseSpeedKmh: aircraft.cruiseSpeedKmh,
    fuelBurnLitresPerHour: aircraft.fuelBurnLitresPerHour,
    fuelPriceCentsPerLitre: fuelPriceCentsPerLitre(),
    seats,
  });
  await prisma.flight.create({
    data: {
      pilotId: pilot.id,
      aircraftId: aircraft.id,
      departureCode: from.code,
      destinationCode: to.code,
      departureAt: new Date(Date.now() + 7 * 24 * 3600 * 1000),
      seats,
      distanceKm: distance,
      suggestedPriceCents: suggested,
      priceCents: suggested,
    },
  });
}

if (require.main === module) {
  const prisma = new PrismaClient();
  seed(prisma)
    .then(() => console.log("Seed done"))
    .finally(() => prisma.$disconnect());
}
