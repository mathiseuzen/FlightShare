import { PrismaClient } from "@prisma/client";

// One connection only: SQLite has a single writer, and several connections make concurrent
// seat holds fail with a socket timeout instead of waiting in line (NFR4).
const url = process.env.DATABASE_URL ?? "";
export const prisma = new PrismaClient({
  datasourceUrl: url.includes("connection_limit") ? url : `${url}${url.includes("?") ? "&" : "?"}connection_limit=1`,
});
