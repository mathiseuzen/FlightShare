import { Prisma } from "@prisma/client";
import { Router } from "express";
import { requireRole, requireVerifiedLicence } from "../auth";
import { seatsTaken, takenSeatNumbers } from "../bookings";
import { prisma } from "../db";
import { airportCodeField, dateField, HttpError, idParam, intField } from "../http";
import { distanceKm, fuelPriceCentsPerLitre, priceRange, suggestPriceCents } from "../pricing";

export const flightsRouter = Router();

const MAX_SEATS = 20;

const flightInclude = {
  departure: true,
  destination: true,
  aircraft: true,
  pilot: { select: { name: true } },
} satisfies Prisma.FlightInclude;

type FlightWithRelations = Prisma.FlightGetPayload<{ include: typeof flightInclude }>;

// FR7: what a flight shows.
function toFlightDto(f: FlightWithRelations, taken = 0) {
  const airport = (a: FlightWithRelations["departure"]) => ({ code: a.code, name: a.name, city: a.city });
  return {
    id: f.id,
    departure: airport(f.departure),
    destination: airport(f.destination),
    departureAt: f.departureAt.toISOString(),
    aircraft: { model: f.aircraft.model, registration: f.aircraft.registration },
    pilot: { name: f.pilot.name },
    seats: f.seats,
    seatsLeft: f.seats - taken,
    distanceKm: f.distanceKm,
    price: { amount: f.priceCents, currency: f.currency },
    status: f.status,
  };
}

// FR4: suggested price for a route, aircraft and number of seats.
async function quote(pilotId: number, body: unknown) {
  const departureCode = airportCodeField(body, "departureCode");
  const destinationCode = airportCodeField(body, "destinationCode");
  if (departureCode === destinationCode) {
    throw new HttpError(400, "INVALID_INPUT", "Departure and destination must be different");
  }
  const aircraftId = intField(body, "aircraftId", 1, Number.MAX_SAFE_INTEGER);
  const seats = intField(body, "seats", 1, MAX_SEATS);

  const [departure, destination, aircraft] = await Promise.all([
    prisma.airport.findUnique({ where: { code: departureCode } }),
    prisma.airport.findUnique({ where: { code: destinationCode } }),
    prisma.aircraft.findUnique({ where: { id: aircraftId } }),
  ]);
  if (!departure || !destination) throw new HttpError(404, "AIRPORT_NOT_FOUND", "Unknown airport code");
  if (!aircraft || aircraft.pilotId !== pilotId) throw new HttpError(404, "AIRCRAFT_NOT_FOUND", "Unknown aircraft");

  const distance = Math.round(distanceKm(departure, destination));
  const suggestedPriceCents = suggestPriceCents({
    distanceKm: distance,
    cruiseSpeedKmh: aircraft.cruiseSpeedKmh,
    fuelBurnLitresPerHour: aircraft.fuelBurnLitresPerHour,
    fuelPriceCentsPerLitre: fuelPriceCentsPerLitre(),
    seats,
  });
  return { departureCode, destinationCode, aircraftId, seats, distanceKm: distance, suggestedPriceCents };
}

// FR3: search by destination, optionally from a departure airport. Only future, published flights.
// FR3: public, so a visitor sees the results before logging in. Booking still needs a login.
flightsRouter.get("/", async (req, res) => {
  const destinationCode = airportCodeField(req.query, "destination");
  const departureCode = req.query.departure === undefined ? undefined : airportCodeField(req.query, "departure");
  const flights = await prisma.flight.findMany({
    where: { destinationCode, departureCode, status: "published", departureAt: { gt: new Date() } },
    include: flightInclude,
    orderBy: { departureAt: "asc" },
    take: 50,
  });
  const taken = await seatsTaken(flights.map((f) => f.id));
  res.json(flights.map((f) => toFlightDto(f, taken.get(f.id))));
});

// takenSeats: seat numbers already taken on the plan, for the seat map.
flightsRouter.get("/:id", requireRole(), async (req, res) => {
  const flight = await prisma.flight.findUnique({ where: { id: idParam(req.params.id) }, include: flightInclude });
  if (!flight) throw new HttpError(404, "NOT_FOUND", "Flight not found");
  const takenSeats = [...(await takenSeatNumbers(flight.id))].sort((a, b) => a - b);
  res.json({ ...toFlightDto(flight, (await seatsTaken([flight.id])).get(flight.id)), takenSeats });
});

// FR4: the publishing form shows the suggested price and the allowed range before the pilot submits.
flightsRouter.post("/quote", requireRole("pilot"), async (req, res) => {
  const q = await quote(req.user!.id, req.body);
  const range = priceRange(q.suggestedPriceCents);
  res.json({
    distanceKm: q.distanceKm,
    suggestedPrice: { amount: q.suggestedPriceCents, currency: "EUR" },
    minPrice: { amount: range.min, currency: "EUR" },
    maxPrice: { amount: range.max, currency: "EUR" },
  });
});

// FR2, FR4: publish a flight. Without priceCents, the suggested price is used.
flightsRouter.post("/", requireRole("pilot"), requireVerifiedLicence, async (req, res) => {
  const q = await quote(req.user!.id, req.body);
  const departureAt = dateField(req.body, "departureAt");
  if (departureAt <= new Date()) throw new HttpError(400, "INVALID_INPUT", "departureAt must be in the future");

  const range = priceRange(q.suggestedPriceCents);
  const priceCents =
    req.body.priceCents === undefined ? q.suggestedPriceCents : intField(req.body, "priceCents", 1, 10_000_000);
  if (priceCents < range.min || priceCents > range.max) {
    throw new HttpError(422, "PRICE_OUT_OF_RANGE", `Price must be between ${range.min} and ${range.max} cents`);
  }

  const flight = await prisma.flight.create({
    data: {
      pilotId: req.user!.id,
      aircraftId: q.aircraftId,
      departureCode: q.departureCode,
      destinationCode: q.destinationCode,
      departureAt,
      seats: q.seats,
      distanceKm: q.distanceKm,
      suggestedPriceCents: q.suggestedPriceCents,
      priceCents,
    },
    include: flightInclude,
  });
  res.status(201).json(toFlightDto(flight));
});
