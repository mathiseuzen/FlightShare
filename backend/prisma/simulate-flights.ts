import { PrismaClient } from "@prisma/client";
import { distanceKm, fuelPriceCentsPerLitre, suggestPriceCents } from "../src/pricing";

// Adds simulated flights to the database for demos and load checks. It never deletes anything.
// Run: npm run db:simulate -- 400     (default 90, max 500 per run). Uses the existing verified pilots and aircraft.
// Flights depart between 1 and 90 days from now. Prices come from the normal formula (FR4).

// Run: npm run db:simulate -- wide   adds, for the first verified pilot's aircraft, 3 fully free flights on every
// ordered pair of major airports (days 3..87, 09:00 UTC). Idempotent: an existing flight is not added again.
const WIDE = process.argv[2] === "wide";
const COUNT = WIDE ? 0 : Math.max(1, Math.min(500, Number(process.argv[2] ?? 90)));
const WIDE_CODES = ["LFPG", "LFPO", "LFPB", "LFPN", "LFMN", "LFLL", "LFML", "LFBO", "LFBD", "LFRS", "LFST", "LFMT", "LFRN", "LFQQ", "LFBH", "LFLB", "LFTH", "LFMP", "LFRB", "LFRZ", "LFSB", "LFOB", "LFOK", "LFKJ", "LFKB", "LFMH", "LFBZ", "LFCR", "LFLC", "LFRK", "LFJL", "LFMK", "LFTW", "LFMD", "LFBI", "LFLS"];

// Small seeded random generator, so the same count always gives the same flights.
// The seed depends on the flights already in the database, so each run adds new flights, not copies.
let seed = 42;
const rand = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
const pick = <T>(xs: T[]): T => xs[Math.floor(rand() * xs.length)];

const AIRPORT_CODES = ["LFPN", "LFMN", "LFLL", "LFRS", "LFBD", "LFML", "LFBO", "LFST", "LFPG", "LFMT", "LFTH", "LFLB", "LFBH", "LFRN", "LFMP", "LFQQ"];

async function main() {
  const prisma = new PrismaClient();
  try {
    seed += await prisma.flight.count();
    const airports = await prisma.airport.findMany({ where: { code: { in: AIRPORT_CODES } } });
    const aircraft = await prisma.aircraft.findMany({ where: { pilot: { licenceStatus: "verified" } } });
    if (airports.length < 2 || aircraft.length === 0) {
      throw new Error("Need at least 2 known airports and one verified pilot with an aircraft: run the seed first.");
    }

    const fuel = fuelPriceCentsPerLitre();
    const now = Date.now();
    const rows = [];
    if (WIDE) {
      const plane = aircraft[0];
      const wide = await prisma.airport.findMany({ where: { code: { in: WIDE_CODES } } });
      const day0 = new Date(now);
      day0.setUTCHours(9, 0, 0, 0);
      const seats = 4;
      const have = new Set(
        (await prisma.flight.findMany({ where: { aircraftId: plane.id }, select: { departureCode: true, destinationCode: true, departureAt: true } }))
          .map((f) => `${f.departureCode}${f.destinationCode}${f.departureAt.getTime()}`),
      );
      let n = 0;
      for (const from of wide) for (const to of wide) {
        if (from.code === to.code) continue;
        const distance = Math.round(distanceKm(from, to));
        const suggested = suggestPriceCents({ distanceKm: distance, cruiseSpeedKmh: plane.cruiseSpeedKmh, fuelBurnLitresPerHour: plane.fuelBurnLitresPerHour, fuelPriceCentsPerLitre: fuel, seats });
        for (let k = 0; k < 3; k++) {
          // Offset per pair so departures spread over the period; same pair gets 3 dates ~28 days apart.
          const day = 3 + ((n++ % 28) + k * 28);
          const departureAt = new Date(day0.getTime() + day * 86_400_000);
          if (have.has(`${from.code}${to.code}${departureAt.getTime()}`)) continue;
          rows.push({ pilotId: plane.pilotId, aircraftId: plane.id, departureCode: from.code, destinationCode: to.code, departureAt, seats, distanceKm: distance, suggestedPriceCents: suggested, priceCents: suggested });
        }
      }
    }
    for (let i = 0; i < COUNT; i++) {
      const from = pick(airports);
      let to = pick(airports);
      while (to.code === from.code) to = pick(airports);
      const plane = pick(aircraft);
      const seats = 1 + Math.floor(rand() * 6); // 1 to 6 seats
      const distance = Math.round(distanceKm(from, to));
      const suggested = suggestPriceCents({
        distanceKm: distance,
        cruiseSpeedKmh: plane.cruiseSpeedKmh,
        fuelBurnLitresPerHour: plane.fuelBurnLitresPerHour,
        fuelPriceCentsPerLitre: fuel,
        seats,
      });
      // Departure: day 1 to 90 from now, between 07:00 and 19:00 UTC, on a 30-minute grid.
      const day = 1 + Math.floor(rand() * 90);
      const slot = 14 + Math.floor(rand() * 24); // half-hours from 07:00
      const departureAt = new Date(now + day * 86_400_000);
      departureAt.setUTCHours(Math.floor(slot / 2), slot % 2 === 0 ? 0 : 30, 0, 0);
      rows.push({
        pilotId: plane.pilotId,
        aircraftId: plane.id,
        departureCode: from.code,
        destinationCode: to.code,
        departureAt,
        seats,
        distanceKm: distance,
        suggestedPriceCents: suggested,
        priceCents: suggested,
      });
    }

    const { count } = await prisma.flight.createMany({ data: rows });
    console.log(`Added ${count} simulated flights.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e.message ?? e);
  process.exit(1);
});
