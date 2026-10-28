import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/password";
import { distanceKm, fuelPriceCentsPerLitre, suggestPriceCents } from "../src/pricing";

// shortcut: sample of French airports with approximate coordinates; replace with the SIA AIP import (FR8).
const AIRPORTS = [
  { code: "LFPG", name: "Paris-Charles de Gaulle", city: "Paris", latitude: 49.0097, longitude: 2.5479 },
  { code: "LFPO", name: "Paris-Orly", city: "Paris", latitude: 48.7233, longitude: 2.3794 },
  { code: "LFPN", name: "Toussus-le-Noble", city: "Toussus-le-Noble", latitude: 48.7519, longitude: 2.1061 },
  { code: "LFMN", name: "Nice Côte d'Azur", city: "Nice", latitude: 43.6584, longitude: 7.2159 },
  { code: "LFMD", name: "Cannes-Mandelieu", city: "Cannes", latitude: 43.542, longitude: 6.9535 },
  { code: "LFML", name: "Marseille Provence", city: "Marseille", latitude: 43.4367, longitude: 5.215 },
  { code: "LFLL", name: "Lyon Saint-Exupéry", city: "Lyon", latitude: 45.7256, longitude: 5.0811 },
  { code: "LFBO", name: "Toulouse-Blagnac", city: "Toulouse", latitude: 43.6293, longitude: 1.3638 },
  { code: "LFBD", name: "Bordeaux-Mérignac", city: "Bordeaux", latitude: 44.8283, longitude: -0.7156 },
  { code: "LFRS", name: "Nantes Atlantique", city: "Nantes", latitude: 47.1532, longitude: -1.6107 },
  { code: "LFRB", name: "Brest Bretagne", city: "Brest", latitude: 48.4479, longitude: -4.4185 },
  { code: "LFST", name: "Strasbourg-Entzheim", city: "Strasbourg", latitude: 48.5383, longitude: 7.6282 },
  { code: "LFLB", name: "Chambéry Aix-les-Bains", city: "Chambéry", latitude: 45.6381, longitude: 5.8803 },
  { code: "LFKJ", name: "Ajaccio Napoléon Bonaparte", city: "Ajaccio", latitude: 41.9236, longitude: 8.8029 },
  { code: "LFTZ", name: "La Mole Saint-Tropez", city: "La Mole", latitude: 43.2054, longitude: 6.482 },
];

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
  for (const airport of AIRPORTS) {
    await prisma.airport.upsert({ where: { code: airport.code }, update: airport, create: airport });
  }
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
  const [from, to] = [AIRPORTS[2], AIRPORTS[3]]; // Toussus-le-Noble to Nice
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
