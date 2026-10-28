import { Router } from "express";
import { requireRole } from "../auth";
import { prisma } from "../db";
import { intField, numberField, stringField } from "../http";

// FR2: the pilot enters their own aircraft and its consumption.
// shortcut: consumption is not checked yet (open question in docs/status.md), only kept in a plausible range.
export const aircraftRouter = Router();

aircraftRouter.get("/", requireRole("pilot"), async (req, res) => {
  res.json(await prisma.aircraft.findMany({ where: { pilotId: req.user!.id }, orderBy: { id: "asc" } }));
});

aircraftRouter.post("/", requireRole("pilot"), async (req, res) => {
  const aircraft = await prisma.aircraft.create({
    data: {
      pilotId: req.user!.id,
      registration: stringField(req.body, "registration", 10).toUpperCase(),
      model: stringField(req.body, "model", 60),
      cruiseSpeedKmh: intField(req.body, "cruiseSpeedKmh", 80, 800),
      fuelBurnLitresPerHour: numberField(req.body, "fuelBurnLitresPerHour", 5, 400),
    },
  });
  res.status(201).json(aircraft);
});
