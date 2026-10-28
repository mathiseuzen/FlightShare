import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchAirport } from "../src/airportdb";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("airportdb.io lookup (FR8)", () => {
  it("does not call the API without a token", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("AIRPORTDB_API_TOKEN", "");
    expect(await fetchAirport("LFPN")).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("maps the API response to our airport", async () => {
    vi.stubEnv("AIRPORTDB_API_TOKEN", "test-token");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            ident: "LFPN",
            name: "Toussus-le-Noble Airport",
            latitude_deg: 48.75,
            longitude_deg: 2.1,
            iso_country: "FR",
            municipality: "Toussus-le-Noble, Yvelines",
          }),
        ),
      ),
    );
    expect(await fetchAirport("LFPN")).toEqual({
      code: "LFPN",
      name: "Toussus-le-Noble Airport",
      city: "Toussus-le-Noble",
      latitude: 48.75,
      longitude: 2.1,
      country: "FR",
    });
  });

  it("returns null for an unknown code", async () => {
    vi.stubEnv("AIRPORTDB_API_TOKEN", "test-token");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("", { status: 404 })));
    expect(await fetchAirport("LFZZ")).toBeNull();
  });
});
