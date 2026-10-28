import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seed } from "../prisma/seed";
import { app } from "../src/app";
import { prisma } from "../src/db";

beforeAll(() => seed(prisma));
afterAll(() => prisma.$disconnect());

const nextYear = () => new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString();
let counter = 0;
const uniqueEmail = () => `user${Date.now()}${counter++}@example.com`;

function pilotBody(email = uniqueEmail()) {
  return {
    email,
    password: "longpassword",
    name: "New Pilot",
    role: "pilot",
    licenceNumber: `FRA.FCL.${Date.now()}${counter++}`,
    licenceType: "ppl",
    licenceExpiresAt: nextYear(),
  };
}

describe("sign-up (FR1)", () => {
  it("creates a client account, stores it, and logs in", async () => {
    const agent = request.agent(app);
    const email = uniqueEmail();
    const res = await agent
      .post("/api/auth/signup")
      .send({ email, password: "longpassword", name: "New Client", role: "client" })
      .expect(201);
    expect(res.body).toMatchObject({ email, role: "client", licenceStatus: null });

    const row = await prisma.user.findUnique({ where: { email } });
    expect(row?.passwordHash).not.toContain("longpassword");
    expect((await agent.get("/api/auth/me").expect(200)).body.email).toBe(email);
  });

  it("refuses an email already used", async () => {
    const res = await request(app)
      .post("/api/auth/signup")
      .send({ email: "client@flightshare.test", password: "longpassword", name: "Copy", role: "client" })
      .expect(409);
    expect(res.body.error.code).toBe("ALREADY_EXISTS");
  });

  it("refuses a short password, a bad email and the admin role", async () => {
    const base = { email: uniqueEmail(), password: "longpassword", name: "X", role: "client" };
    await request(app).post("/api/auth/signup").send({ ...base, password: "short" }).expect(400);
    await request(app).post("/api/auth/signup").send({ ...base, email: "not-an-email" }).expect(400);
    await request(app).post("/api/auth/signup").send({ ...base, role: "admin" }).expect(400);
  });

  it("asks a pilot for a valid licence", async () => {
    const { licenceNumber, ...noLicence } = pilotBody();
    await request(app).post("/api/auth/signup").send(noLicence).expect(400);
    await request(app).post("/api/auth/signup").send({ ...pilotBody(), licenceType: "XYZ" }).expect(400);
    await request(app).post("/api/auth/signup").send({ ...pilotBody(), licenceExpiresAt: "2020-01-01" }).expect(400);
  });

  it("creates a pilot with a pending licence", async () => {
    const res = await request(app).post("/api/auth/signup").send(pilotBody()).expect(201);
    expect(res.body).toMatchObject({ role: "pilot", licenceStatus: "pending" });
  });
});

describe("licence check by an admin (FR1)", () => {
  it("blocks publication until an admin verifies the licence", async () => {
    const pilot = request.agent(app);
    const signup = await pilot.post("/api/auth/signup").send(pilotBody()).expect(201);
    const aircraft = await pilot
      .post("/api/aircraft")
      .send({ registration: "F-GNEW", model: "Robin DR400", cruiseSpeedKmh: 220, fuelBurnLitresPerHour: 35 })
      .expect(201);
    const flight = {
      departureCode: "LFPN",
      destinationCode: "LFLL",
      aircraftId: aircraft.body.id,
      seats: 2,
      departureAt: nextYear(),
    };

    const blocked = await pilot.post("/api/flights").send(flight).expect(403);
    expect(blocked.body.error.code).toBe("LICENCE_NOT_VERIFIED");

    const admin = request.agent(app);
    await admin.post("/api/auth/login").send({ email: "admin@flightshare.test", password: "password123" }).expect(200);
    const pending = await admin.get("/api/admin/pilots?status=pending").expect(200);
    expect(pending.body.map((p: { id: number }) => p.id)).toContain(signup.body.id);
    await admin.post(`/api/admin/pilots/${signup.body.id}/licence`).send({ decision: "verified" }).expect(200);

    await pilot.post("/api/flights").send(flight).expect(201);
  });

  it("keeps admin routes for admins only", async () => {
    const client = request.agent(app);
    await client.post("/api/auth/login").send({ email: "client@flightshare.test", password: "password123" }).expect(200);
    await client.get("/api/admin/pilots").expect(403);
  });
});
