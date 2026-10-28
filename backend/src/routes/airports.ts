import { Router } from "express";
import { findOrFetchAirport } from "../airportdb";
import { requireRole } from "../auth";
import { prisma } from "../db";
import { airportCodeField, HttpError, numberField } from "../http";
import { distanceKm } from "../pricing";

export const airportsRouter = Router();

// FR8: search airports by code, name or city. A full ICAO code is looked up on airportdb.io if not cached yet.
airportsRouter.get("/", requireRole(), async (req, res) => {
  const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
  if (/^[A-Za-z]{4}$/.test(q)) await findOrFetchAirport(q.toUpperCase());
  const airports = await prisma.airport.findMany({
    where: q ? { OR: [{ code: { contains: q.toUpperCase() } }, { name: { contains: q } }, { city: { contains: q } }] } : undefined,
    orderBy: { name: "asc" },
    take: 20,
  });
  res.json(airports);
});

// FR3: departure airport from the device location. NFR7: the position is only used here and never stored.
// shortcut: only airports already in our database are compared; airportdb.io has no search by position.
airportsRouter.get("/nearest", requireRole(), async (req, res) => {
  const query = { lat: Number(req.query.lat), lng: Number(req.query.lng) };
  const position = { latitude: numberField(query, "lat", -90, 90), longitude: numberField(query, "lng", -180, 180) };
  const airports = await prisma.airport.findMany();
  if (!airports.length) throw new HttpError(404, "NOT_FOUND", "No airport loaded");
  const withDistance = airports.map((airport) => ({ ...airport, distanceKm: Math.round(distanceKm(position, airport)) }));
  res.json(withDistance.reduce((best, a) => (a.distanceKm < best.distanceKm ? a : best)));
});

airportsRouter.get("/:code", requireRole(), async (req, res) => {
  const airport = await findOrFetchAirport(airportCodeField(req.params, "code"));
  if (!airport) throw new HttpError(404, "AIRPORT_NOT_FOUND", "Unknown French airport code");
  res.json(airport);
});
