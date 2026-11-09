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

// Seat numbers taken on the plan by approved and paid requests (FR5). Legacy requests without numbers take no number.
export async function takenSeatNumbers(flightId: number, db: Db = prisma): Promise<Set<number>> {
  const rows = await db.booking.findMany({
    where: { flightId, status: { in: ["approved", "paid"] }, seatNumbers: { not: null } },
    select: { seatNumbers: true },
  });
  return new Set(rows.flatMap((r) => parseSeatNumbers(r.seatNumbers)));
}

export function parseSeatNumbers(value: string | null): number[] {
  return value ? value.split(",").map(Number) : [];
}
