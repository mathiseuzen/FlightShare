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

// A flight with its own seats, so tests do not share seats.
async function newFlight(seats: number) {
  const pilot = await prisma.user.findUniqueOrThrow({ where: { email: "pilot@flightshare.test" } });
  const base = await prisma.flight.findFirstOrThrow({ where: { pilotId: pilot.id } });
  const { id: _id, createdAt: _c, ...data } = base;
  return prisma.flight.create({ data: { ...data, seats } });
}

beforeAll(() => seed(prisma));
afterAll(() => prisma.$disconnect());

describe("seat hold (FR5, FR11, FR15)", () => {
  it("holds seats, fixes the price and lowers seatsLeft", async () => {
    const flight = await newFlight(4);
    const client = await login("client@flightshare.test");
    const res = await client.post(`/api/flights/${flight.id}/bookings`).send({ seats: 3 }).expect(201);
    expect(res.body).toMatchObject({
      seats: 3,
      status: "held",
      refundStatus: "not_required",
      price: { amount: flight.priceCents, currency: "EUR" },
      total: { amount: flight.priceCents * 3 },
    });
    expect((await client.get(`/api/flights/${flight.id}`).expect(200)).body.seatsLeft).toBe(1);
    expect((await client.get("/api/bookings").expect(200)).body.map((b: { id: number }) => b.id)).toContain(res.body.id);
  });

  it("refuses when not enough seats are left and holds nothing", async () => {
    const flight = await newFlight(2);
    const client = await login("client@flightshare.test");
    const res = await client.post(`/api/flights/${flight.id}/bookings`).send({ seats: 3 }).expect(409);
    expect(res.body.error.code).toBe("SEATS_UNAVAILABLE");
    expect(await prisma.booking.count({ where: { flightId: flight.id } })).toBe(0);
  });

  it("releases the seats of an expired hold", async () => {
    const flight = await newFlight(2);
    const client = await login("client@flightshare.test");
    const { body } = await client.post(`/api/flights/${flight.id}/bookings`).send({ seats: 2 }).expect(201);
    await prisma.booking.update({ where: { id: body.id }, data: { holdExpiresAt: new Date(Date.now() - 1000) } });
    expect((await client.get(`/api/flights/${flight.id}`).expect(200)).body.seatsLeft).toBe(2);
    await client.post(`/api/flights/${flight.id}/bookings`).send({ seats: 2 }).expect(201);
    expect((await prisma.booking.findUniqueOrThrow({ where: { id: body.id } })).status).toBe("expired");
  });

  it("refuses bad input, unknown and past flights, and other roles", async () => {
    const client = await login("client@flightshare.test");
    const flight = await newFlight(2);
    await client.post(`/api/flights/${flight.id}/bookings`).send({ seats: 0 }).expect(400);
    await client.post("/api/flights/999999/bookings").send({ seats: 1 }).expect(404);
    const past = await prisma.flight.update({ where: { id: flight.id }, data: { departureAt: new Date(Date.now() - 1000) } });
    await client.post(`/api/flights/${past.id}/bookings`).send({ seats: 1 }).expect(422);
    const pilot = await login("pilot@flightshare.test");
    await pilot.post(`/api/flights/${flight.id}/bookings`).send({ seats: 1 }).expect(403);
    await request(app).get("/api/bookings").expect(401);
  });

  it("never sells more than 5 seats to 20 simultaneous requests (NFR4)", async () => {
    const flight = await newFlight(5);
    const client = await login("client@flightshare.test");
    const results = await Promise.all(
      Array.from({ length: 20 }, () => client.post(`/api/flights/${flight.id}/bookings`).send({ seats: 1 })),
    );
    expect(results.filter((r) => r.status === 201)).toHaveLength(5);
    expect(results.filter((r) => r.status === 409)).toHaveLength(15);
    expect((await client.get(`/api/flights/${flight.id}`)).body.seatsLeft).toBe(0);
  });
});
