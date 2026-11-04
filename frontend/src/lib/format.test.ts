import { describe, expect, it } from "vitest";
import { centsToInput, flightState, formatMoney, parseAmountToCents, priceRangeError, shortName } from "./format";
import { distanceKm } from "./geo";

describe("formatMoney", () => {
  it("drops the decimals of whole amounts and keeps the currency code", () => {
    expect(formatMoney({ amount: 8400, currency: "EUR" })).toBe("84 EUR");
    expect(formatMoney({ amount: 7947, currency: "EUR" })).toBe("79.47 EUR");
  });
});

describe("price input", () => {
  it("parses decimals with a point or a comma", () => {
    expect(parseAmountToCents("84")).toBe(8400);
    expect(parseAmountToCents("84,5")).toBe(8450);
    expect(parseAmountToCents("0")).toBeNull();
    expect(parseAmountToCents("abc")).toBeNull();
    expect(parseAmountToCents("1.234")).toBeNull();
  });
  it("round-trips", () => {
    expect(centsToInput(7947)).toBe("79.47");
    expect(centsToInput(8400)).toBe("84");
  });
  it("checks the 30% range", () => {
    const min = { amount: 5563, currency: "EUR" };
    const max = { amount: 10331, currency: "EUR" };
    expect(priceRangeError(7947, min, max)).toBeNull();
    expect(priceRangeError(5562, min, max)).toMatch(/between/);
    expect(priceRangeError(10332, min, max)).toMatch(/between/);
    expect(priceRangeError(null, min, max)).toBe("Enter a price.");
  });
});

describe("shortName", () => {
  it("keeps first name and last initial", () => {
    expect(shortName("Paul Pilot")).toBe("Paul P.");
    expect(shortName("Madonna")).toBe("Madonna");
  });
});

describe("flightState", () => {
  const now = Date.parse("2026-11-10T12:00:00Z");
  it("is computed from status and departure time", () => {
    expect(flightState({ status: "published", departureAt: "2026-11-11T08:00:00Z" }, now)).toBe("upcoming");
    expect(flightState({ status: "published", departureAt: "2026-11-10T08:00:00Z" }, now)).toBe("departed");
    expect(flightState({ status: "completed", departureAt: "2026-11-10T08:00:00Z" }, now)).toBe("completed");
    expect(flightState({ status: "cancelled", departureAt: "2026-11-12T08:00:00Z" }, now)).toBe("cancelled");
  });
});

describe("distanceKm", () => {
  it("is close to the known Paris to Nice distance", () => {
    const d = distanceKm(48.8566, 2.3522, 43.7102, 7.262);
    expect(d).toBeGreaterThan(670);
    expect(d).toBeLessThan(700);
  });
});
