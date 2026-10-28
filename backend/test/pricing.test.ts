import { describe, expect, it } from "vitest";
import { distanceKm, priceRange, suggestPriceCents } from "../src/pricing";

describe("pricing (FR4)", () => {
  it("computes the great-circle distance", () => {
    const toussus = { latitude: 48.7519, longitude: 2.1061 };
    const nice = { latitude: 43.6584, longitude: 7.2159 };
    expect(Math.round(distanceKm(toussus, nice))).toBeGreaterThan(680);
    expect(Math.round(distanceKm(toussus, nice))).toBeLessThan(700);
  });

  it("splits the fuel cost between passengers and the pilot", () => {
    // 220 km at 220 km/h = 1 h, 35 L/h, 2.90 €/L = 101.50 €, split by 3 passengers + pilot
    const price = suggestPriceCents({
      distanceKm: 220,
      cruiseSpeedKmh: 220,
      fuelBurnLitresPerHour: 35,
      fuelPriceCentsPerLitre: 290,
      seats: 3,
    });
    expect(price).toBe(2538);
  });

  it("allows ±30% around the suggested price", () => {
    expect(priceRange(10000)).toEqual({ min: 7000, max: 13000 });
    expect(priceRange(2538)).toEqual({ min: 1777, max: 3299 });
  });
});
