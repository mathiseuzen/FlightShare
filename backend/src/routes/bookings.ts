import type { Booking, Flight } from "@prisma/client";
import { Router } from "express";
import { requireRole } from "../auth";
import { parseSeatNumbers, seatsTaken, takenSeatNumbers } from "../bookings";
import { prisma } from "../db";
import { HttpError, idParam, intField } from "../http";

// The seats the client picks on the plan, e.g. [2, 3]. Each number is a seat of the flight.
function seatNumbersField(source: unknown): number[] | undefined {
  const value = (source as Record<string, unknown> | undefined)?.seatNumbers;
  if (value === undefined) return undefined;
  if (!Array.isArray(value) || value.length < 1 || value.length > 20 || !value.every((n) => Number.isInteger(n) && n >= 1 && n <= 200)) {
    throw new HttpError(400, "INVALID_INPUT", "seatNumbers must be a list of 1 to 20 seat numbers");
  }
  if (new Set(value).size !== value.length) throw new HttpError(400, "INVALID_INPUT", "A seat can only be chosen once");
  return value as number[];
}
import { stripe } from "../stripe";

// Mounted on /api: it serves /flights/:id/bookings, /bookings and /pilot/bookings.
export const bookingsRouter = Router();

// Request states: pending -> approved -> paid (FR9), pending -> rejected, and pending | approved | paid -> cancelled (by the client).
function toBookingDto(
  b: Booking & { client?: { name: string } },
  f: Pick<Flight, "id" | "departureCode" | "destinationCode" | "departureAt">,
) {
  return {
    id: b.id,
    flight: { id: f.id, departureCode: f.departureCode, destinationCode: f.destinationCode, departureAt: f.departureAt.toISOString() },
    ...(b.client && { client: { name: b.client.name } }),
    seats: b.seats,
    seatNumbers: parseSeatNumbers(b.seatNumbers),
    price: { amount: b.priceCents, currency: b.currency }, // per passenger, fixed at request (FR15)
    total: { amount: b.priceCents * b.seats, currency: b.currency },
    status: b.status,
    refundStatus: b.refundStatus,
    createdAt: b.createdAt.toISOString(),
  };
}

function seatsLeftOrThrow(flight: Flight, taken: number, seats: number) {
  const left = flight.seats - taken;
  if (seats > left) throw new HttpError(409, "SEATS_UNAVAILABLE", `Only ${left} seats left`);
}

function assertUpcoming(flight: Flight) {
  if (flight.status !== "published" || flight.departureAt <= new Date()) {
    throw new HttpError(422, "FLIGHT_NOT_BOOKABLE", "This flight cannot be booked");
  }
}

// FR5: a client requests seats, either chosen on the plan (seatNumbers) or auto-assigned (seats).
// Nothing is reserved until the pilot approves.
bookingsRouter.post("/flights/:id/bookings", requireRole("client"), async (req, res) => {
  const flightId = idParam(req.params.id);
  const chosen = seatNumbersField(req.body);
  const seats = chosen ? chosen.length : intField(req.body, "seats", 1, 20);
  const booking = await prisma.$transaction(async (tx) => {
    // Same write lock as the approval: no two requests can take the same seat (NFR4).
    await tx.$executeRaw`UPDATE "Flight" SET "seats" = "seats" WHERE "id" = ${flightId}`;
    const flight = await tx.flight.findUnique({ where: { id: flightId } });
    if (!flight) throw new HttpError(404, "NOT_FOUND", "Flight not found");
    assertUpcoming(flight);
    seatsLeftOrThrow(flight, (await seatsTaken([flightId], tx)).get(flightId) ?? 0, seats);

    const takenNumbers = await takenSeatNumbers(flightId, tx);
    if (chosen) {
      if (chosen.some((n) => n > flight.seats)) throw new HttpError(400, "INVALID_INPUT", `Seats go from 1 to ${flight.seats}`);
      if (chosen.some((n) => takenNumbers.has(n))) {
        throw new HttpError(409, "SEAT_TAKEN", "One of these seats is already taken");
      }
    }
    // Auto-assigned requests get their seat numbers at approval, so two pending requests never fight over seat 1.
    const created = await tx.booking.create({
      data: {
        flightId,
        clientId: req.user!.id,
        seats,
        seatNumbers: chosen ? [...chosen].sort((a, b) => a - b).join(",") : null,
        priceCents: flight.priceCents,
        currency: flight.currency,
      },
    });
    return { created, flight };
  });
  res.status(201).json(toBookingDto(booking.created, booking.flight));
});

// FR5: the client's own requests, newest first.
bookingsRouter.get("/bookings", requireRole("client"), async (req, res) => {
  const bookings = await prisma.booking.findMany({
    where: { clientId: req.user!.id },
    include: { flight: true },
    orderBy: { createdAt: "desc" },
  });
  res.json(bookings.map((b) => toBookingDto(b, b.flight)));
});

// The client cancels their own request before departure. Seats are freed. A paid request is refunded in full.
// shortcut: full refund only; partial refunds wait for the rules in docs/ideas.md.
bookingsRouter.post("/bookings/:id/cancel", requireRole("client"), async (req, res) => {
  const booking = await prisma.booking.findUnique({ where: { id: idParam(req.params.id) }, include: { flight: true } });
  if (!booking || booking.clientId !== req.user!.id) throw new HttpError(404, "NOT_FOUND", "Booking not found");
  if (booking.flight.departureAt <= new Date()) throw new HttpError(422, "FLIGHT_DEPARTED", "This flight has already left");
  if (!["pending", "approved", "paid"].includes(booking.status)) {
    throw new HttpError(409, "WRONG_STATUS", `This request is ${booking.status}`);
  }

  let refundStatus = booking.refundStatus;
  if (booking.status === "paid") {
    if (!booking.stripePaymentIntentId) throw new HttpError(500, "PAYMENT_MISSING", "No payment found for this request");
    try {
      await stripe().refunds.create({ payment_intent: booking.stripePaymentIntentId });
      refundStatus = "refunded";
    } catch {
      await prisma.booking.update({ where: { id: booking.id }, data: { refundStatus: "failed" } });
      throw new HttpError(502, "REFUND_FAILED", "The refund failed. The request stays paid, try again later.");
    }
  }
  const updated = await prisma.booking.update({
    where: { id: booking.id },
    data: { status: "cancelled", refundStatus },
  });
  res.json(toBookingDto({ ...updated, client: undefined }, booking.flight));
});

// Requests on the pilot's own flights, newest first. ?status=pending to filter.
bookingsRouter.get("/pilot/bookings", requireRole("pilot"), async (req, res) => {
  const status = typeof req.query.status === "string" ? req.query.status : undefined;
  const bookings = await prisma.booking.findMany({
    where: { flight: { pilotId: req.user!.id }, status },
    include: { flight: true, client: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
  });
  res.json(bookings.map((b) => toBookingDto(b, b.flight)));
});

// The pilot decides on a pending request of one of their flights.
async function decide(bookingId: number, pilotId: number, decision: "approved" | "rejected") {
  return prisma.$transaction(async (tx) => {
    // Take SQLite's write lock first, so two approvals cannot both count the same free seats (NFR4).
    await tx.$executeRaw`UPDATE "Booking" SET "status" = "status" WHERE "id" = ${bookingId}`;
    const booking = await tx.booking.findUnique({
      where: { id: bookingId },
      include: { flight: true, client: { select: { name: true } } },
    });
    if (!booking || booking.flight.pilotId !== pilotId) throw new HttpError(404, "NOT_FOUND", "Booking not found");
    if (booking.status !== "pending") throw new HttpError(409, "WRONG_STATUS", `This request is already ${booking.status}`);
    let assigned: string | undefined;
    if (decision === "approved") {
      assertUpcoming(booking.flight);
      // Seats are counted in the same transaction as the approval, so the flight is never overbooked.
      seatsLeftOrThrow(booking.flight, (await seatsTaken([booking.flightId], tx)).get(booking.flightId) ?? 0, booking.seats);
      // Chosen seats must still be free. Automatic requests get the first free seats now.
      const taken = await takenSeatNumbers(booking.flightId, tx);
      const chosen = parseSeatNumbers(booking.seatNumbers);
      if (chosen.some((n) => taken.has(n))) throw new HttpError(409, "SEAT_TAKEN", "One of the chosen seats is already taken");
      if (!chosen.length) {
        const free = Array.from({ length: booking.flight.seats }, (_, i) => i + 1).filter((n) => !taken.has(n));
        if (free.length < booking.seats) throw new HttpError(409, "SEATS_UNAVAILABLE", `Only ${free.length} seats left`);
        assigned = free.slice(0, booking.seats).join(",");
      }
    }
    const updated = await tx.booking.update({
      where: { id: bookingId },
      data: { status: decision, ...(assigned && { seatNumbers: assigned }) },
    });
    return toBookingDto({ ...updated, client: booking.client }, booking.flight);
  });
}

bookingsRouter.post("/bookings/:id/approve", requireRole("pilot"), async (req, res) => {
  res.json(await decide(idParam(req.params.id), req.user!.id, "approved"));
});

bookingsRouter.post("/bookings/:id/reject", requireRole("pilot"), async (req, res) => {
  res.json(await decide(idParam(req.params.id), req.user!.id, "rejected"));
});
