import express from "express";
import { errorHandler, HttpError } from "./http";
import { adminRouter } from "./routes/admin";
import { aircraftRouter } from "./routes/aircraft";
import { airportsRouter } from "./routes/airports";
import { authRouter } from "./routes/auth";
import { bookingsRouter } from "./routes/bookings";
import { flightsRouter } from "./routes/flights";

export const app = express();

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

app.use("/api", () => {
  throw new HttpError(404, "NOT_FOUND", "No such route");
});

app.use(errorHandler);
