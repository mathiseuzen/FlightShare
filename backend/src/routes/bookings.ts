import type { Booking, Flight } from "@prisma/client";
import { Router } from "express";
import { requireRole } from "../auth";
import { expireHolds, HOLD_MINUTES } from "../bookings";
import { prisma } from "../db";
import { HttpError, idParam, intField } from "../http";

// Mounted on /api: it serves /flights/:id/bookings and /bookings.
export const bookingsRouter = Router();

function toBookingDto(b: Booking, f: Pick<Flight, "id" | "departureCode" | "destinationCode" | "departureAt">) {
  return {
    id: b.id,
    flight: { id: f.id, departureCode: f.departureCode, destinationCode: f.destinationCode, departureAt: f.departureAt.toISOString() },
    seats: b.seats,
    price: { amount: b.priceCents, currency: b.currency }, // per passenger, fixed at booking (FR15)
    total: { amount: b.priceCents * b.seats, currency: b.currency },
    status: b.status,
    refundStatus: b.refundStatus,
    holdExpiresAt: b.holdExpiresAt.toISOString(),
  };
}

// FR5, FR11: hold seats for 15 minutes. Nothing is charged here.
bookingsRouter.post("/flights/:id/bookings", requireRole("client"), async (req, res) => {
  const flightId = idParam(req.params.id);
  const seats = intField(req.body, "seats", 1, 20);

  const { booking, flight } = await prisma.$transaction(async (tx) => {
    // Take SQLite's write lock first, so two requests cannot both count the same free seats (NFR4).
    await tx.$executeRaw`UPDATE "Flight" SET "seats" = "seats" WHERE "id" = ${flightId}`;
    const flight = await tx.flight.findUnique({ where: { id: flightId } });
    if (!flight) throw new HttpError(404, "NOT_FOUND", "Flight not found");
    if (flight.status !== "published" || flight.departureAt <= new Date()) {
      throw new HttpError(422, "FLIGHT_NOT_BOOKABLE", "This flight cannot be booked");
    }

    await expireHolds(tx);
    const taken = await tx.booking.aggregate({
      where: { flightId, status: { in: ["held", "confirmed"] } },
      _sum: { seats: true },
    });
    const left = flight.seats - (taken._sum.seats ?? 0);
    if (seats > left) throw new HttpError(409, "SEATS_UNAVAILABLE", `Only ${left} seats left`);

    const booking = await tx.booking.create({
      data: {
        flightId,
        clientId: req.user!.id,
        seats,
        priceCents: flight.priceCents,
        currency: flight.currency,
        holdExpiresAt: new Date(Date.now() + HOLD_MINUTES * 60_000),
      },
    });
    return { booking, flight };
  });
  res.status(201).json(toBookingDto(booking, flight));
});

// FR5: the client's own bookings, newest first.
bookingsRouter.get("/bookings", requireRole("client"), async (req, res) => {
  await expireHolds();
  const bookings = await prisma.booking.findMany({
    where: { clientId: req.user!.id },
    include: { flight: true },
    orderBy: { createdAt: "desc" },
  });
  res.json(bookings.map((b) => toBookingDto(b, b.flight)));
});
