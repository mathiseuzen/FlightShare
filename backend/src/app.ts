import express from "express";
import path from "node:path";
import { errorHandler, HttpError } from "./http";
import { adminRouter } from "./routes/admin";
import { aircraftRouter } from "./routes/aircraft";
import { airportsRouter } from "./routes/airports";
import { authRouter } from "./routes/auth";
import { flightsRouter } from "./routes/flights";

export const app = express();

app.use(express.json());

// Plain HTML test page for the existing routes (same origin, so the session cookie just works).
app.get("/mvp", (_req, res) => {
  res.sendFile(path.join(__dirname, "../../frontend/mvp.html"));
});

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRouter);
app.use("/api/airports", airportsRouter);
app.use("/api/aircraft", aircraftRouter);
app.use("/api/flights", flightsRouter);
app.use("/api/admin", adminRouter);

app.use("/api", () => {
  throw new HttpError(404, "NOT_FOUND", "No such route");
});

app.use(errorHandler);
