import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { seed } from "../prisma/seed";
import { app } from "../src/app";
import { prisma } from "../src/db";

// Stripe is faked: no network call. The webhook "signature" is valid only when the header says so.
const stripeMock = vi.hoisted(() => ({
  checkout: { sessions: { create: vi.fn(), retrieve: vi.fn() } },
  refunds: { create: vi.fn() },
  webhooks: {
    constructEvent: vi.fn((body: Buffer, sig: string) => {
      if (sig !== "valid") throw new Error("bad signature");
      return JSON.parse(body.toString());
    }),
  },
}));
vi.mock("../src/stripe", () => ({ appUrl: () => "http://app.test", stripe: () => stripeMock }));

async function login(email: string) {
  const agent = request.agent(app);
  await agent.post("/api/auth/login").send({ email, password: "password123" }).expect(200);
  return agent;
}

async function newFlight(seats: number) {
  const pilot = await prisma.user.findUniqueOrThrow({ where: { email: "pilot@flightshare.test" } });
  const base = await prisma.flight.findFirstOrThrow({ where: { pilotId: pilot.id } });
  const { id: _id, createdAt: _c, ...data } = base;
  return prisma.flight.create({ data: { ...data, seats, departureAt: new Date(Date.now() + 86_400_000) } });
}

// A request that the pilot has approved.
async function approvedBooking(seats = 2) {
  const flight = await newFlight(5);
  const client = await login("client@flightshare.test");
  const { body } = await client.post(`/api/flights/${flight.id}/bookings`).send({ seats }).expect(201);
  const pilot = await login("pilot@flightshare.test");
  await pilot.post(`/api/bookings/${body.id}/approve`).expect(200);
  return { flight, booking: body, client };
}

function paidEvent(bookingId: number, sessionId = "cs_1") {
  return {
    id: `evt_${sessionId}`,
    type: "checkout.session.completed",
    data: {
      object: {
        id: sessionId,
        payment_status: "paid",
        payment_intent: "pi_1",
        metadata: { bookingId: String(bookingId) },
      },
    },
  };
}

beforeAll(() => {
  process.env.STRIPE_WEBHOOK_SECRET = "whsec_test";
  return seed(prisma);
});
afterAll(() => prisma.$disconnect());
beforeEach(() => {
  stripeMock.checkout.sessions.create.mockReset().mockResolvedValue({ id: "cs_1", url: "https://checkout.test/cs_1" });
  stripeMock.refunds.create.mockReset().mockResolvedValue({ id: "re_1" });
});

describe("payment after approval (FR9, FR12, FR13)", () => {
  it("opens a checkout for an approved request and counts the attempt", async () => {
    const { booking, client } = await approvedBooking(2);
    const res = await client.post(`/api/bookings/${booking.id}/payment`).expect(201);
    expect(res.body.url).toBe("https://checkout.test/cs_1");
    const args = stripeMock.checkout.sessions.create.mock.calls[0][0];
    expect(args.line_items[0]).toMatchObject({ quantity: 2, price_data: { currency: "eur", unit_amount: booking.price.amount } });
    expect(args.metadata.bookingId).toBe(String(booking.id));
    const row = await prisma.booking.findUniqueOrThrow({ where: { id: booking.id } });
    expect(row).toMatchObject({ stripeSessionId: "cs_1", paymentAttempts: 1 });
  });

  it("refuses payment for a request that is not approved", async () => {
    const flight = await newFlight(5);
    const client = await login("client@flightshare.test");
    const { body } = await client.post(`/api/flights/${flight.id}/bookings`).send({ seats: 1 }).expect(201);
    const res = await client.post(`/api/bookings/${body.id}/payment`).expect(409);
    expect(res.body.error.code).toBe("WRONG_STATUS");
    expect(stripeMock.checkout.sessions.create).not.toHaveBeenCalled();
  });

  it("allows at most 3 payment attempts", async () => {
    const { booking, client } = await approvedBooking(1);
    for (let i = 0; i < 3; i++) await client.post(`/api/bookings/${booking.id}/payment`).expect(201);
    const res = await client.post(`/api/bookings/${booking.id}/payment`).expect(422);
    expect(res.body.error.code).toBe("PAYMENT_ATTEMPTS_EXHAUSTED");
  });

  it("marks the request paid from a verified webhook, and ignores duplicates", async () => {
    const { booking, client } = await approvedBooking(2);
    await client.post(`/api/bookings/${booking.id}/payment`).expect(201);

    await request(app).post("/api/webhooks/stripe").set("stripe-signature", "forged").set("Content-Type", "application/json")
      .send(JSON.stringify(paidEvent(booking.id))).expect(400);
    expect((await prisma.booking.findUniqueOrThrow({ where: { id: booking.id } })).status).toBe("approved");

    const event = JSON.stringify(paidEvent(booking.id));
    await request(app).post("/api/webhooks/stripe").set("stripe-signature", "valid").set("Content-Type", "application/json").send(event).expect(200);
    await request(app).post("/api/webhooks/stripe").set("stripe-signature", "valid").set("Content-Type", "application/json").send(event).expect(200);
    const row = await prisma.booking.findUniqueOrThrow({ where: { id: booking.id } });
    expect(row).toMatchObject({ status: "paid", stripePaymentIntentId: "pi_1" });
  });

  it("keeps a paid request's seats taken", async () => {
    const { flight, booking, client } = await approvedBooking(3);
    await client.post(`/api/bookings/${booking.id}/payment`).expect(201);
    await request(app).post("/api/webhooks/stripe").set("stripe-signature", "valid").set("Content-Type", "application/json")
      .send(JSON.stringify(paidEvent(booking.id, "cs_1"))).expect(200);
    expect((await client.get(`/api/flights/${flight.id}`)).body.seatsLeft).toBe(2);
  });
});

describe("confirming the payment with Stripe directly (no webhook needed)", () => {
  it("marks the request paid when Stripe says the session is paid", async () => {
    const { booking, client } = await approvedBooking(1);
    await client.post(`/api/bookings/${booking.id}/payment`).expect(201);
    stripeMock.checkout.sessions.retrieve.mockResolvedValueOnce({
      id: "cs_1", payment_status: "paid", payment_intent: "pi_9", metadata: { bookingId: String(booking.id) },
    });
    const res = await client.post(`/api/bookings/${booking.id}/payment/sync`).expect(200);
    expect(res.body.status).toBe("paid");
    expect(stripeMock.checkout.sessions.retrieve).toHaveBeenCalledWith("cs_1");
    expect((await prisma.booking.findUniqueOrThrow({ where: { id: booking.id } })).stripePaymentIntentId).toBe("pi_9");
  });

  it("leaves the request approved when Stripe has not received the payment", async () => {
    const { booking, client } = await approvedBooking(1);
    await client.post(`/api/bookings/${booking.id}/payment`).expect(201);
    stripeMock.checkout.sessions.retrieve.mockResolvedValueOnce({ id: "cs_1", payment_status: "unpaid", metadata: { bookingId: String(booking.id) } });
    const res = await client.post(`/api/bookings/${booking.id}/payment/sync`).expect(200);
    expect(res.body.status).toBe("approved");
  });

  it("refuses a request of another client", async () => {
    const { booking } = await approvedBooking(1);
    await (await login("client2@flightshare.test")).post(`/api/bookings/${booking.id}/payment/sync`).expect(404);
  });
});

describe("cancelling a paid request", () => {
  it("refunds the payment in full and frees the seats", async () => {
    const { flight, booking, client } = await approvedBooking(2);
    await client.post(`/api/bookings/${booking.id}/payment`).expect(201);
    await request(app).post("/api/webhooks/stripe").set("stripe-signature", "valid").set("Content-Type", "application/json")
      .send(JSON.stringify(paidEvent(booking.id, "cs_1"))).expect(200);

    const res = await client.post(`/api/bookings/${booking.id}/cancel`).expect(200);
    expect(res.body.status).toBe("cancelled");
    expect(stripeMock.refunds.create).toHaveBeenCalledWith({ payment_intent: "pi_1" });
    expect((await prisma.booking.findUniqueOrThrow({ where: { id: booking.id } })).refundStatus).toBe("refunded");
    expect((await client.get(`/api/flights/${flight.id}`)).body.seatsLeft).toBe(5);
  });

  it("keeps the request paid when the refund fails", async () => {
    const { booking, client } = await approvedBooking(1);
    await client.post(`/api/bookings/${booking.id}/payment`).expect(201);
    await request(app).post("/api/webhooks/stripe").set("stripe-signature", "valid").set("Content-Type", "application/json")
      .send(JSON.stringify(paidEvent(booking.id, "cs_1"))).expect(200);
    stripeMock.refunds.create.mockRejectedValueOnce(new Error("stripe down"));

    await client.post(`/api/bookings/${booking.id}/cancel`).expect(502);
    const row = await prisma.booking.findUniqueOrThrow({ where: { id: booking.id } });
    expect(row).toMatchObject({ status: "paid", refundStatus: "failed" });
  });
});
