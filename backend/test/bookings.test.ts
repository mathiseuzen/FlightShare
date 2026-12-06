import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seed } from "../prisma/seed";
import { app } from "../src/app";
import { prisma } from "../src/db";
import { hashPassword } from "../src/password";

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

async function request_(seats: number, flightId: number, email = "client@flightshare.test") {
  const client = await login(email);
  return (await client.post(`/api/flights/${flightId}/bookings`).send({ seats }).expect(201)).body;
}

describe("seat requests (FR5, FR15)", () => {
  it("creates a pending request with a fixed price, without taking seats", async () => {
    const flight = await newFlight(4);
    const client = await login("client@flightshare.test");
    const res = await client.post(`/api/flights/${flight.id}/bookings`).send({ seats: 3 }).expect(201);
    expect(res.body).toMatchObject({
      seats: 3,
      status: "pending",
      price: { amount: flight.priceCents, currency: "EUR" },
      total: { amount: flight.priceCents * 3 },
    });
    expect((await client.get(`/api/flights/${flight.id}`).expect(200)).body.seatsLeft).toBe(4);
    expect((await client.get("/api/bookings").expect(200)).body.map((b: { id: number }) => b.id)).toContain(res.body.id);
  });

  it("refuses a request bigger than the seats left", async () => {
    const flight = await newFlight(2);
    const client = await login("client@flightshare.test");
    const res = await client.post(`/api/flights/${flight.id}/bookings`).send({ seats: 3 }).expect(409);
    expect(res.body.error.code).toBe("SEATS_UNAVAILABLE");
    expect(await prisma.booking.count({ where: { flightId: flight.id } })).toBe(0);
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
});

describe("pilot decision and client cancellation", () => {
  it("approves a request, then refuses an extra one beyond capacity", async () => {
    const flight = await newFlight(3);
    const first = await request_(2, flight.id);
    const second = await request_(2, flight.id, "client2@flightshare.test");
    const pilot = await login("pilot@flightshare.test");

    const pending = (await pilot.get("/api/pilot/bookings?status=pending").expect(200)).body.map((b: { id: number }) => b.id);
    expect(pending).toEqual(expect.arrayContaining([first.id, second.id]));

    expect((await pilot.post(`/api/bookings/${first.id}/approve`).expect(200)).body.status).toBe("approved");
    const res = await pilot.post(`/api/bookings/${second.id}/approve`).expect(409);
    expect(res.body.error.code).toBe("SEATS_UNAVAILABLE");
    expect((await prisma.booking.findUniqueOrThrow({ where: { id: second.id } })).status).toBe("pending");
    expect((await pilot.get(`/api/flights/${flight.id}`)).body.seatsLeft).toBe(1);

    expect((await pilot.post(`/api/bookings/${second.id}/reject`).expect(200)).body.status).toBe("rejected");
    await pilot.post(`/api/bookings/${second.id}/approve`).expect(409);
  });

  it("frees approved seats when the client cancels", async () => {
    const flight = await newFlight(2);
    const booking = await request_(2, flight.id);
    const pilot = await login("pilot@flightshare.test");
    await pilot.post(`/api/bookings/${booking.id}/approve`).expect(200);
    const client = await login("client@flightshare.test");
    expect((await client.post(`/api/bookings/${booking.id}/cancel`).expect(200)).body.status).toBe("cancelled");
    expect((await client.get(`/api/flights/${flight.id}`)).body.seatsLeft).toBe(2);
    await client.post(`/api/bookings/${booking.id}/cancel`).expect(409);
  });

  it("only lets the owner act", async () => {
    const flight = await newFlight(2);
    const booking = await request_(1, flight.id);
    // The demo data has one pilot only: make a second one for this check.
    await prisma.user.upsert({
      where: { email: "other-pilot@flightshare.test" },
      update: {},
      create: { email: "other-pilot@flightshare.test", name: "Other Pilot", role: "pilot", passwordHash: hashPassword("password123") },
    });
    await (await login("other-pilot@flightshare.test")).post(`/api/bookings/${booking.id}/approve`).expect(404);
    await (await login("client2@flightshare.test")).post(`/api/bookings/${booking.id}/cancel`).expect(404);
    await (await login("client@flightshare.test")).post(`/api/bookings/${booking.id}/approve`).expect(403);
  });

  it("never approves more than 5 seats out of 20 simultaneous approvals (NFR4)", async () => {
    const flight = await newFlight(5);
    const ids: number[] = [];
    for (let i = 0; i < 20; i++) ids.push((await request_(1, flight.id)).id);
    const pilot = await login("pilot@flightshare.test");
    const results = await Promise.all(ids.map((id) => pilot.post(`/api/bookings/${id}/approve`)));
    expect(results.filter((r) => r.status === 200)).toHaveLength(5);
    expect(results.filter((r) => r.status === 409)).toHaveLength(15);
    expect((await pilot.get(`/api/flights/${flight.id}`)).body.seatsLeft).toBe(0);
  });
});

describe("seat plan (FR5)", () => {
  it("keeps the seats the client picked and shows them as taken once approved", async () => {
    const flight = await newFlight(4);
    const client = await login("client@flightshare.test");
    const res = await client.post(`/api/flights/${flight.id}/bookings`).send({ seatNumbers: [3, 1] }).expect(201);
    expect(res.body.seatNumbers).toEqual([1, 3]);
    expect(res.body.seats).toBe(2);
    const pilot = await login("pilot@flightshare.test");
    await pilot.post(`/api/bookings/${res.body.id}/approve`).expect(200);
    expect((await client.get(`/api/flights/${flight.id}`)).body.takenSeats).toEqual([1, 3]);
  });

  it("refuses a seat that is already taken, out of range, or chosen twice", async () => {
    const flight = await newFlight(3);
    const client = await login("client@flightshare.test");
    const first = await client.post(`/api/flights/${flight.id}/bookings`).send({ seatNumbers: [1] }).expect(201);
    await (await login("pilot@flightshare.test")).post(`/api/bookings/${first.body.id}/approve`).expect(200);
    const taken = await client.post(`/api/flights/${flight.id}/bookings`).send({ seatNumbers: [1, 2] }).expect(409);
    expect(taken.body.error.code).toBe("SEAT_TAKEN");
    await client.post(`/api/flights/${flight.id}/bookings`).send({ seatNumbers: [9] }).expect(400);
    await client.post(`/api/flights/${flight.id}/bookings`).send({ seatNumbers: [2, 2] }).expect(400);
  });

  it("never approves two requests for the same seat", async () => {
    const flight = await newFlight(3);
    const a = await request_(1, flight.id);
    const b = await request_(1, flight.id, "client2@flightshare.test");
    const client = await login("client@flightshare.test");
    const pickA = await client.post(`/api/flights/${flight.id}/bookings`).send({ seatNumbers: [2] }).expect(201);
    const clientTwo = await login("client2@flightshare.test");
    const pickB = await clientTwo.post(`/api/flights/${flight.id}/bookings`).send({ seatNumbers: [2] }).expect(201);
    const pilot = await login("pilot@flightshare.test");
    await pilot.post(`/api/bookings/${pickA.body.id}/approve`).expect(200);
    const second = await pilot.post(`/api/bookings/${pickB.body.id}/approve`).expect(409);
    expect(second.body.error.code).toBe("SEAT_TAKEN");
    expect(a.id).toBeDefined();
    expect(b.id).toBeDefined();
  });
});
