import { Router } from "express";
import { requireRole } from "../auth";
import { prisma } from "../db";
import { HttpError, idParam, stringField } from "../http";

// FR1: manual licence check by an admin (demo fallback for the French public API).
export const adminRouter = Router();

adminRouter.use(requireRole("admin"));

adminRouter.get("/pilots", async (req, res) => {
  const status = typeof req.query.status === "string" ? req.query.status : undefined;
  const pilots = await prisma.user.findMany({
    where: { role: "pilot", licenceStatus: status },
    select: { id: true, email: true, name: true, licenceNumber: true, licenceType: true, licenceExpiresAt: true, licenceStatus: true },
    orderBy: { id: "asc" },
  });
  res.json(pilots);
});

adminRouter.post("/pilots/:id/licence", async (req, res) => {
  const decision = stringField(req.body, "decision", 10);
  if (decision !== "verified" && decision !== "refused") {
    throw new HttpError(400, "INVALID_INPUT", "decision must be verified or refused");
  }
  const id = idParam(req.params.id);
  const pilot = await prisma.user.findUnique({ where: { id } });
  if (!pilot || pilot.role !== "pilot") throw new HttpError(404, "NOT_FOUND", "Pilot not found");
  const updated = await prisma.user.update({ where: { id }, data: { licenceStatus: decision } });
  res.json({ id: updated.id, licenceStatus: updated.licenceStatus });
});
