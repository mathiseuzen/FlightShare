// FR4: suggested price per passenger from distance, fuel price, aircraft consumption and passengers.

export const PRICE_MARGIN_PERCENT = 30;

// shortcut: fuel price fixed by hand (project plan), replace with a fuel price source when one is chosen.
export function fuelPriceCentsPerLitre(): number {
  return Number(process.env.FUEL_PRICE_CENTS_PER_LITRE ?? 290);
}

type Point = { latitude: number; longitude: number };

// Great-circle distance (haversine).
export function distanceKm(a: Point, b: Point): number {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = rad(b.latitude - a.latitude);
  const dLng = rad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

export function suggestPriceCents(input: {
  distanceKm: number;
  cruiseSpeedKmh: number;
  fuelBurnLitresPerHour: number;
  fuelPriceCentsPerLitre: number;
  seats: number;
}): number {
  const hours = input.distanceKm / input.cruiseSpeedKmh;
  const fuelCostCents = hours * input.fuelBurnLitresPerHour * input.fuelPriceCentsPerLitre;
  // The pilot pays their own share, so the cost is split between the passengers and the pilot.
  return Math.round(fuelCostCents / (input.seats + 1));
}

export function priceRange(suggestedCents: number): { min: number; max: number } {
  return {
    min: Math.ceil((suggestedCents * (100 - PRICE_MARGIN_PERCENT)) / 100),
    max: Math.floor((suggestedCents * (100 + PRICE_MARGIN_PERCENT)) / 100),
  };
}
