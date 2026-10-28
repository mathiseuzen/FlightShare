import { randomBytes } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { prisma } from "./db";
import { HttpError } from "./http";

export type Role = "client" | "pilot" | "admin";
export type SessionUser = { id: number; email: string; name: string; role: Role; licenceStatus: string | null };

export function toSessionUser(user: { id: number; email: string; name: string; role: string; licenceStatus: string | null }): SessionUser {
  return { id: user.id, email: user.email, name: user.name, role: user.role as Role, licenceStatus: user.licenceStatus };
}

declare global {
  namespace Express {
    interface Request {
      user?: SessionUser;
    }
  }
}

export const SESSION_COOKIE = "sid";

// shortcut: sessions live in memory and are lost when the server restarts; move to a DB table if needed.
const sessions = new Map<string, number>();

export function createSession(userId: number): string {
  const token = randomBytes(32).toString("hex");
  sessions.set(token, userId);
  return token;
}

export function endSession(token: string | undefined) {
  if (token) sessions.delete(token);
}

export function sessionToken(req: Request): string | undefined {
  for (const part of (req.headers.cookie ?? "").split(";")) {
    const [name, ...value] = part.trim().split("=");
    if (name === SESSION_COOKIE) return value.join("=");
  }
  return undefined;
}

// FR6: every route needs a login, and each role only reaches its own routes. No roles = any logged-in user.
export function requireRole(...roles: Role[]) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    const userId = sessions.get(sessionToken(req) ?? "");
    const user = userId === undefined ? null : await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new HttpError(401, "NOT_LOGGED_IN", "Log in first");
    if (roles.length && !roles.includes(user.role as Role)) {
      throw new HttpError(403, "WRONG_ROLE", `Only for: ${roles.join(", ")}`);
    }
    req.user = toSessionUser(user);
    next();
  };
}

// FR1: a pilot publishes flights only once an admin has verified the licence. Use after requireRole("pilot").
export function requireVerifiedLicence(req: Request, _res: Response, next: NextFunction) {
  if (req.user?.licenceStatus !== "verified") {
    throw new HttpError(403, "LICENCE_NOT_VERIFIED", "Your licence has not been verified by an admin yet");
  }
  next();
}
