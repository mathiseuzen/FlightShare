import type { Prisma } from "@prisma/client";
import { prisma } from "./db";

type Db = Prisma.TransactionClient | typeof prisma;

// Approved and paid requests take seats. Pending requests do not, so the pilot's approval is the real check.
export async function seatsTaken(flightIds: number[], db: Db = prisma): Promise<Map<number, number>> {
  const rows = await db.booking.groupBy({
    by: ["flightId"],
    where: { flightId: { in: flightIds }, status: { in: ["approved", "paid"] } },
    _sum: { seats: true },
  });
  return new Map(rows.map((r) => [r.flightId, r._sum.seats ?? 0]));
}
