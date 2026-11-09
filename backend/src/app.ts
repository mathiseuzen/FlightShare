import express from "express";
import { errorHandler, HttpError } from "./http";
import { adminRouter } from "./routes/admin";
import { aircraftRouter } from "./routes/aircraft";
import { airportsRouter } from "./routes/airports";
import { authRouter } from "./routes/auth";
import { bookingsRouter } from "./routes/bookings";
import { flightsRouter } from "./routes/flights";
import { handleStripeWebhook, paymentsRouter, stripeWebhook } from "./routes/payments";

export const app = express();

// Stripe needs the raw body to check its signature, so it comes before the JSON parser.
app.post("/api/webhooks/stripe", stripeWebhook, handleStripeWebhook);

app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRouter);
app.use("/api/airports", airportsRouter);
app.use("/api/aircraft", aircraftRouter);
app.use("/api/flights", flightsRouter);
app.use("/api/admin", adminRouter);
app.use("/api", bookingsRouter);
app.use("/api", paymentsRouter);

app.use("/api", () => {
  throw new HttpError(404, "NOT_FOUND", "No such route");
});

app.use(errorHandler);
