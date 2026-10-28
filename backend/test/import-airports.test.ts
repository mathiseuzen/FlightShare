import { describe, expect, it } from "vitest";
import { frenchAirports, parseCsvLine } from "../prisma/import-airports";

describe("airport import (FR8)", () => {
  it("parses quoted fields, commas and doubled quotes", () => {
    expect(parseCsvLine('1,"a,b","say ""hi""",,x')).toEqual(["1", "a,b", 'say "hi"', "", "x"]);
  });

  it("keeps French aerodromes with an LFxx code only", () => {
    const csv = [
      '"id","ident","type","name","latitude_deg","longitude_deg","iso_country","municipality"',
      '1,"LFPN","medium_airport","Toussus-le-Noble Airport",48.7519,2.10619,"FR","Toussus-le-Noble, Yvelines"',
      '2,"LFXX","heliport","Some Heliport",48,2,"FR","Paris"',
      '3,"EGLL","large_airport","Heathrow",51.47,-0.45,"GB","London"',
      '4,"FR-0001","small_airport","Farm strip",45,1,"FR",""',
    ].join("\n");
    expect(frenchAirports(csv)).toEqual([
      { code: "LFPN", name: "Toussus-le-Noble Airport", city: "Toussus-le-Noble", latitude: 48.7519, longitude: 2.10619, country: "FR" },
    ]);
  });
});
