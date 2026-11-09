import { Router } from "express";
import { requireRole } from "../auth";
import { prisma } from "../db";
import { airportCodeField, HttpError, numberField } from "../http";
import { distanceKm } from "../pricing";

export const airportsRouter = Router();

// Accents, case and punctuation do not matter: "compiegne", "Saint-Aubin" and "saint aubin" all match.
const fold = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

// FR8: search airports by code, name or city, as the user types. Each word must start a word of the airport.
// Exact city or code first, then names starting with the query.
// shortcut: all airports are read and filtered in memory, fine for about 500 rows, add an indexed search column above a few thousand.
// FR3, FR8: public, so a visitor can search before logging in.
airportsRouter.get("/", async (req, res) => {
  const airports = await prisma.airport.findMany({ orderBy: { name: "asc" } });
  const q = typeof req.query.q === "string" ? fold(req.query.q) : "";
  if (!q) return res.json(airports.slice(0, 20));
  const words = q.split(" ");
  const ranked = airports.flatMap((airport) => {
    const code = airport.code.toLowerCase();
    const city = fold(airport.city);
    const name = fold(airport.name);
    const tokens = `${code} ${name} ${city}`.split(" ");
    if (!words.every((word) => tokens.some((token) => token.startsWith(word)))) return [];
    const rank = city === q || code === q ? 0 : [city, name].some((text) => text.startsWith(q)) ? 1 : 2;
    return [{ airport, rank }];
  });
  ranked.sort((a, b) => a.rank - b.rank);
  res.json(ranked.slice(0, 20).map((r) => r.airport));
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
