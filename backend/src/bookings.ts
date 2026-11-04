import type { Prisma } from "@prisma/client";
import { prisma } from "./db";

export const HOLD_MINUTES = 15; // FR11

// FR11: expired holds release their seats. Run before anything that counts seats.
export async function expireHolds(db: Prisma.TransactionClient | typeof prisma = prisma) {
  await db.booking.updateMany({
    where: { status: "held", holdExpiresAt: { lte: new Date() } },
    data: { status: "expired" },
  });
}

// Seats held or confirmed, per flight.
export async function seatsTaken(flightIds: number[]): Promise<Map<number, number>> {
  await expireHolds();
  const rows = await prisma.booking.groupBy({
    by: ["flightId"],
    where: { flightId: { in: flightIds }, status: { in: ["held", "confirmed"] } },
    _sum: { seats: true },
  });
  return new Map(rows.map((r) => [r.flightId, r._sum.seats ?? 0]));
}
