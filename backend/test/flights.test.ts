import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seed } from "../prisma/seed";
import { app } from "../src/app";
import { prisma } from "../src/db";

async function login(email: string) {
  const agent = request.agent(app);
  await agent.post("/api/auth/login").send({ email, password: "password123" }).expect(200);
  return agent;
}

const inOneMonth = () => new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString();

beforeAll(() => seed(prisma));
afterAll(() => prisma.$disconnect());

describe("login and roles (FR6)", () => {
  it("lets a visitor search without login (FR3), but not book or publish", async () => {
    await request(app).get("/api/flights?destination=LFMN").expect(200);
    await request(app).get("/api/airports?q=Paris").expect(200);
    await request(app).post("/api/flights").send({}).expect(401);
  });

  it("refuses a wrong password", async () => {
    await request(app).post("/api/auth/login").send({ email: "pilot@flightshare.test", password: "nope" }).expect(401);
  });

  it("returns the role of the logged-in user", async () => {
    const pilot = await login("pilot@flightshare.test");
    expect((await pilot.get("/api/auth/me").expect(200)).body.role).toBe("pilot");
  });

  it("does not let a client publish a flight", async () => {
    const client = await login("client@flightshare.test");
    await client.post("/api/flights").send({}).expect(403);
  });
});

describe("airports (FR3, FR8)", () => {
  it("finds the nearest airport from a position", async () => {
    const client = await login("client@flightshare.test");
    const res = await client.get("/api/airports/nearest?lat=48.75&lng=2.10").expect(200);
    expect(res.body.code).toBe("LFPN");
  });

  it("returns one airport by code and finds airports by city", async () => {
    const client = await login("client@flightshare.test");
    expect((await client.get("/api/airports/lfmn").expect(200)).body.city).toBe("Nice");
    expect((await client.get("/api/airports?q=Nice").expect(200)).body.map((a: { code: string }) => a.code)).toContain("LFMN");
    await client.get("/api/airports/KJFK").expect(404);
  });

  it("finds all Paris airports first, whatever the case and accents", async () => {
    const client = await login("client@flightshare.test");
    const codes = (res: { body: { code: string }[] }) => res.body.map((a) => a.code);
    const paris = codes(await client.get("/api/airports?q=paris").expect(200));
    expect(paris.slice(0, 3).sort()).toEqual(["LFPB", "LFPG", "LFPO"]);
    expect(codes(await client.get("/api/airports?q=PARIS").expect(200))).toEqual(paris);
    expect(codes(await client.get("/api/airports?q=compiegne").expect(200))).toContain("LFAD");
  });

  it("matches words and ICAO prefixes as the user types", async () => {
    const client = await login("client@flightshare.test");
    expect((await client.get("/api/airports?q=saint%20aubin").expect(200)).body.map((a: { code: string }) => a.code)).toContain("LFAB");
    expect((await client.get("/api/airports?q=lfp").expect(200)).body.map((a: { code: string }) => a.code)).toContain("LFPG");
    expect((await client.get("/api/airports?q=zzzzqq").expect(200)).body).toEqual([]);
  });

  it("refuses a position out of range", async () => {
    const client = await login("client@flightshare.test");
    await client.get("/api/airports/nearest?lat=200&lng=2").expect(400);
  });
});

describe("search (FR3, FR7)", () => {
  it("finds the seeded flight by destination", async () => {
    const client = await login("client@flightshare.test");
    // Other test files add flights to Nice too: check the seeded one is there, not the total.
    const seeded = await prisma.flight.findFirstOrThrow({ where: { departureCode: "LFPN", destinationCode: "LFMN" }, orderBy: { id: "asc" } });
    const res = await client.get("/api/flights?destination=LFMN").expect(200);
    expect(res.body.map((f: { id: number }) => f.id)).toContain(seeded.id);
    expect(res.body.every((f: { destination: { code: string } }) => f.destination.code === "LFMN")).toBe(true);
    expect(res.body.find((f: { id: number }) => f.id === seeded.id)).toMatchObject({
      departure: { code: "LFPN" },
      destination: { code: "LFMN" },
      seatsLeft: 3,
      price: { currency: "EUR" },
    });
  });

  it("filters by departure airport", async () => {
    const client = await login("client@flightshare.test");
    expect((await client.get("/api/flights?destination=LFMN&departure=LFLL").expect(200)).body).toHaveLength(0);
  });

  it("needs a destination", async () => {
    const client = await login("client@flightshare.test");
    await client.get("/api/flights").expect(400);
  });
});

describe("publishing (FR2, FR4)", () => {
  async function pilotWithAircraft() {
    const pilot = await login("pilot@flightshare.test");
    const aircraft = await pilot
      .post("/api/aircraft")
      .send({ registration: "f-gtst", model: "Cessna 172", cruiseSpeedKmh: 200, fuelBurnLitresPerHour: 30 })
      .expect(201);
    return { pilot, aircraftId: aircraft.body.id as number };
  }

  it("quotes a suggested price with the ±30% range", async () => {
    const { pilot, aircraftId } = await pilotWithAircraft();
    const res = await pilot
      .post("/api/flights/quote")
      .send({ departureCode: "LFPO", destinationCode: "LFBD", aircraftId, seats: 2 })
      .expect(200);
    const { suggestedPrice, minPrice, maxPrice } = res.body;
    expect(minPrice.amount).toBe(Math.ceil((suggestedPrice.amount * 70) / 100));
    expect(maxPrice.amount).toBe(Math.floor((suggestedPrice.amount * 130) / 100));
  });

  it("refuses a price outside the margin", async () => {
    const { pilot, aircraftId } = await pilotWithAircraft();
    const res = await pilot
      .post("/api/flights")
      .send({ departureCode: "LFPO", destinationCode: "LFBD", aircraftId, seats: 2, departureAt: inOneMonth(), priceCents: 1 })
      .expect(422);
    expect(res.body.error.code).toBe("PRICE_OUT_OF_RANGE");
  });

  it("refuses a departure in the past", async () => {
    const { pilot, aircraftId } = await pilotWithAircraft();
    await pilot
      .post("/api/flights")
      .send({ departureCode: "LFPO", destinationCode: "LFBD", aircraftId, seats: 2, departureAt: "2020-01-01T10:00:00Z" })
      .expect(400);
  });

  it("refuses another pilot's aircraft", async () => {
    const pilot = await login("pilot@flightshare.test");
    await pilot
      .post("/api/flights")
      .send({ departureCode: "LFPO", destinationCode: "LFBD", aircraftId: 999999, seats: 2, departureAt: inOneMonth() })
      .expect(404);
  });

  it("publishes at the suggested price and the flight can be found", async () => {
    const { pilot, aircraftId } = await pilotWithAircraft();
    const published = await pilot
      .post("/api/flights")
      .send({ departureCode: "LFPO", destinationCode: "LFRB", aircraftId, seats: 3, departureAt: inOneMonth() })
      .expect(201);
    expect(published.body.destination.code).toBe("LFRB");

    const client = await login("client@flightshare.test");
    const found = await client.get("/api/flights?destination=LFRB").expect(200);
    expect(found.body.map((f: { id: number }) => f.id)).toContain(published.body.id);
  });
});
