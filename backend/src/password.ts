import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

// NFR3: passwords are stored hashed (scrypt with a random salt).
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  const expected = Buffer.from(hash, "hex");
  return timingSafeEqual(scryptSync(password, salt, expected.length), expected);
}
