import { Router } from "express";
import { requireRole } from "../auth";
import { prisma } from "../db";
import { airportCodeField, HttpError, numberField } from "../http";
import { distanceKm } from "../pricing";

export const airportsRouter = Router();

// FR8: search airports by code, name or city. The airports come from the CSV loaded by the seed.
airportsRouter.get("/", requireRole(), async (req, res) => {
  const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
  const airports = await prisma.airport.findMany({
    where: q ? { OR: [{ code: { contains: q.toUpperCase() } }, { name: { contains: q } }, { city: { contains: q } }] } : undefined,
    orderBy: { name: "asc" },
    take: 20,
  });
  res.json(airports);
});

// FR3: departure airport from the device location. NFR7: the position is only used here and never stored.
airportsRouter.get("/nearest", requireRole(), async (req, res) => {
  const query = { lat: Number(req.query.lat), lng: Number(req.query.lng) };
  const position = { latitude: numberField(query, "lat", -90, 90), longitude: numberField(query, "lng", -180, 180) };
  const airports = await prisma.airport.findMany();
  if (!airports.length) throw new HttpError(404, "NOT_FOUND", "No airport loaded");
  const withDistance = airports.map((airport) => ({ ...airport, distanceKm: Math.round(distanceKm(position, airport)) }));
  res.json(withDistance.reduce((best, a) => (a.distanceKm < best.distanceKm ? a : best)));
});

airportsRouter.get("/:code", requireRole(), async (req, res) => {
  const airport = await prisma.airport.findUnique({ where: { code: airportCodeField(req.params, "code") } });
  if (!airport) throw new HttpError(404, "AIRPORT_NOT_FOUND", "Unknown French airport code");
  res.json(airport);
});
