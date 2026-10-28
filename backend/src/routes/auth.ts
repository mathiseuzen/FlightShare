import { Router } from "express";
import { createSession, endSession, requireRole, SESSION_COOKIE, sessionToken } from "../auth";
import { prisma } from "../db";
import { HttpError, stringField } from "../http";
import { verifyPassword } from "../password";

// Sign-up comes in a later task. For now, accounts come from the seed (prisma/seed.ts).
export const authRouter = Router();

authRouter.post("/login", async (req, res) => {
  const email = stringField(req.body, "email", 200).toLowerCase();
  const password = stringField(req.body, "password", 200);
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !verifyPassword(password, user.passwordHash)) {
    throw new HttpError(401, "BAD_CREDENTIALS", "Wrong email or password");
  }
  res.cookie(SESSION_COOKIE, createSession(user.id), { httpOnly: true, sameSite: "lax" });
  res.json({ id: user.id, email: user.email, name: user.name, role: user.role });
});

authRouter.post("/logout", (req, res) => {
  endSession(sessionToken(req));
  res.clearCookie(SESSION_COOKIE);
  res.status(204).end();
});

authRouter.get("/me", requireRole(), (req, res) => {
  res.json(req.user);
});
