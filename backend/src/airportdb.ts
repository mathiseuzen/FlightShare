import type { Airport } from "@prisma/client";
import { prisma } from "./db";
import { HttpError } from "./http";

// FR8: airports come from airportdb.io, one ICAO code per call, and are cached in our database.
const API_URL = "https://airportdb.io/api/v1/airport";

type AirportDbResponse = {
  ident: string;
  name: string;
  latitude_deg: number;
  longitude_deg: number;
  iso_country: string;
  municipality: string | null;
};

// Returns null when airportdb.io does not know the code. Without a token (tests), nothing is fetched.
export async function fetchAirport(code: string): Promise<Airport | null> {
  const token = process.env.AIRPORTDB_API_TOKEN;
  if (!token) return null;
  const response = await fetch(`${API_URL}/${encodeURIComponent(code)}?apiToken=${encodeURIComponent(token)}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new HttpError(502, "AIRPORT_SERVICE_ERROR", "The airport service is not available");
  const data = (await response.json()) as AirportDbResponse;
  return {
    code: data.ident,
    name: data.name,
    city: data.municipality?.split(",")[0].trim() || data.name,
    latitude: data.latitude_deg,
    longitude: data.longitude_deg,
    country: data.iso_country,
  };
}

// Database first, then airportdb.io. Only French airports are kept (scope: France only).
export async function findOrFetchAirport(code: string): Promise<Airport | null> {
  const cached = await prisma.airport.findUnique({ where: { code } });
  if (cached) return cached;
  const airport = await fetchAirport(code);
  if (!airport || airport.country !== "FR") return null;
  return prisma.airport.upsert({ where: { code }, update: airport, create: airport });
}
