import { Prisma } from "@prisma/client";
import { Router } from "express";
import { createSession, endSession, requireRole, SESSION_COOKIE, sessionToken, toSessionUser } from "../auth";
import { prisma } from "../db";
import { dateField, HttpError, stringField } from "../http";
import { hashPassword, verifyPassword } from "../password";

export const authRouter = Router();

const LICENCE_TYPES = ["LAPL", "PPL", "CPL", "ATPL"];

function invalid(message: string): HttpError {
  return new HttpError(400, "INVALID_INPUT", message);
}

// FR1: sign up as a client or as a pilot. A pilot also gives a licence, checked later by an admin.
authRouter.post("/signup", async (req, res) => {
  const email = stringField(req.body, "email", 200).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw invalid("email is not a valid address");
  const password = stringField(req.body, "password", 200);
  if (password.length < 8) throw invalid("password must have at least 8 characters");
  const name = stringField(req.body, "name", 100);
  const role = stringField(req.body, "role", 10);
  if (role !== "client" && role !== "pilot") throw invalid("role must be client or pilot");

  let licence = {};
  if (role === "pilot") {
    const licenceNumber = stringField(req.body, "licenceNumber", 30).toUpperCase();
    if (!/^[A-Z0-9.\-/]{4,30}$/.test(licenceNumber)) throw invalid("licenceNumber has an invalid format");
    const licenceType = stringField(req.body, "licenceType", 4).toUpperCase();
    if (!LICENCE_TYPES.includes(licenceType)) throw invalid(`licenceType must be one of ${LICENCE_TYPES.join(", ")}`);
    const licenceExpiresAt = dateField(req.body, "licenceExpiresAt");
    if (licenceExpiresAt <= new Date()) throw invalid("licenceExpiresAt must be in the future");
    licence = { licenceNumber, licenceType, licenceExpiresAt, licenceStatus: "pending" };
  }

  try {
    const user = await prisma.user.create({
      data: { email, name, role, passwordHash: hashPassword(password), ...licence },
    });
    res.cookie(SESSION_COOKIE, createSession(user.id), { httpOnly: true, sameSite: "lax" });
    res.status(201).json(toSessionUser(user));
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      throw new HttpError(409, "ALREADY_EXISTS", "This email or licence number is already used");
    }
    throw err;
  }
});

authRouter.post("/login", async (req, res) => {
  const email = stringField(req.body, "email", 200).toLowerCase();
  const password = stringField(req.body, "password", 200);
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !verifyPassword(password, user.passwordHash)) {
    throw new HttpError(401, "BAD_CREDENTIALS", "Wrong email or password");
  }
  res.cookie(SESSION_COOKIE, createSession(user.id), { httpOnly: true, sameSite: "lax" });
  res.json(toSessionUser(user));
});

authRouter.post("/logout", (req, res) => {
  endSession(sessionToken(req));
  res.clearCookie(SESSION_COOKIE);
  res.status(204).end();
});

authRouter.get("/me", requireRole(), (req, res) => {
  res.json(req.user);
});
