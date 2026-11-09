import express, { Router } from "express";
import type Stripe from "stripe";
import { requireRole } from "../auth";
import { prisma } from "../db";
import { HttpError, idParam } from "../http";
import { appUrl, stripe } from "../stripe";

// FR9, FR12, FR13: payment after approval, through Stripe Checkout (hosted page, test mode).
export const paymentsRouter = Router();

const MAX_PAYMENT_ATTEMPTS = 3; // FR13

// Start a payment for an approved request. Returns the Stripe Checkout URL to redirect the client to.
paymentsRouter.post("/bookings/:id/payment", requireRole("client"), async (req, res) => {
  const booking = await prisma.booking.findUnique({ where: { id: idParam(req.params.id) }, include: { flight: true } });
  if (!booking || booking.clientId !== req.user!.id) throw new HttpError(404, "NOT_FOUND", "Booking not found");
  if (booking.status !== "approved") throw new HttpError(409, "WRONG_STATUS", `This request is ${booking.status}, not approved`);
  if (booking.flight.departureAt <= new Date()) throw new HttpError(422, "FLIGHT_DEPARTED", "This flight has already left");
  if (booking.paymentAttempts >= MAX_PAYMENT_ATTEMPTS) {
    throw new HttpError(422, "PAYMENT_ATTEMPTS_EXHAUSTED", "Too many payment attempts for this request");
  }

  const session = await stripe().checkout.sessions.create({
    mode: "payment",
    client_reference_id: String(booking.id),
    metadata: { bookingId: String(booking.id) },
    line_items: [
      {
        quantity: booking.seats,
        price_data: {
          currency: booking.currency.toLowerCase(),
          unit_amount: booking.priceCents, // per passenger, fixed at request (FR15)
          product_data: { name: `${booking.flight.departureCode} to ${booking.flight.destinationCode}` },
        },
      },
    ],
    success_url: `${appUrl()}/bookings?payment=success&booking=${booking.id}`,
    cancel_url: `${appUrl()}/bookings?payment=cancelled`,
  });

  await prisma.booking.update({
    where: { id: booking.id },
    data: { stripeSessionId: session.id, paymentAttempts: { increment: 1 } },
  });
  res.status(201).json({ url: session.url });
});

// Checked directly with Stripe when the client comes back from the payment page. Works without the webhook.
// Only moves an approved request to paid, and only if Stripe says the session is paid.
paymentsRouter.post("/bookings/:id/payment/sync", requireRole("client"), async (req, res) => {
  const booking = await prisma.booking.findUnique({ where: { id: idParam(req.params.id) } });
  if (!booking || booking.clientId !== req.user!.id) throw new HttpError(404, "NOT_FOUND", "Booking not found");
  if (booking.status === "approved" && booking.stripeSessionId) {
    const session = await stripe().checkout.sessions.retrieve(booking.stripeSessionId);
    if (session.payment_status === "paid" && session.metadata?.bookingId === String(booking.id)) {
      await prisma.booking.updateMany({
        where: { id: booking.id, status: "approved" },
        data: {
          status: "paid",
          stripePaymentIntentId: typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id,
        },
      });
    }
  }
  const current = await prisma.booking.findUniqueOrThrow({ where: { id: booking.id } });
  res.json({ id: current.id, status: current.status, refundStatus: current.refundStatus });
});

// Stripe webhook (FR12). Mounted before express.json() in app.ts: the signature needs the raw body.
// Duplicates are harmless: the booking moves to "paid" only from "approved".
export const stripeWebhook = express.raw({ type: "application/json" });
export async function handleStripeWebhook(req: express.Request, res: express.Response) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) throw new HttpError(500, "CONFIG", "STRIPE_WEBHOOK_SECRET is not set");
  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(req.body, req.headers["stripe-signature"] as string, secret);
  } catch {
    throw new HttpError(400, "BAD_SIGNATURE", "Invalid Stripe signature");
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const bookingId = Number(session.metadata?.bookingId);
    if (session.payment_status === "paid" && Number.isInteger(bookingId)) {
      await prisma.booking.updateMany({
        where: { id: bookingId, status: "approved" },
        data: {
          status: "paid",
          stripePaymentIntentId: typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id,
        },
      });
    }
  }
  res.json({ received: true });
}
