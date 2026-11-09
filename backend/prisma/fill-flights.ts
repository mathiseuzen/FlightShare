import { PrismaClient } from "@prisma/client";

// Fills upcoming flights that have no request yet with approved and paid seats, so the seat plan
// shows taken seats: some flights empty, some partly taken, some almost full, some full.
// Run: npm run db:fill. Additive: it only touches flights without any request.

const prisma = new PrismaClient();

let seed = 7;
const rand = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);

// Profile -> share of seats taken.
function fillShare(): number {
  const r = rand();
  if (r < 0.35) return 0; // empty
  if (r < 0.65) return 0.2 + rand() * 0.4; // partly taken
  if (r < 0.85) return 0.8 + rand() * 0.15; // almost full
  return 1; // full
}

async function main() {
  const clients = await prisma.user.findMany({ where: { role: "client" }, select: { id: true } });
  if (!clients.length) throw new Error("No client account: run the seed first.");

  const flights = await prisma.flight.findMany({
    where: { status: "published", departureAt: { gt: new Date() }, bookings: { none: {} } },
    orderBy: { id: "asc" },
  });

  let booked = 0;
  for (const flight of flights) {
    const target = Math.round(flight.seats * fillShare());
    if (target === 0) continue;

    // Free seat numbers, in a random order, so taken seats look scattered like a real plan.
    const free = Array.from({ length: flight.seats }, (_, i) => i + 1);
    for (let i = free.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [free[i], free[j]] = [free[j], free[i]];
    }

    let left = target;
    while (left > 0) {
      const size = Math.min(left, 1 + Math.floor(rand() * 2)); // 1 or 2 seats per request
      const numbers = free.splice(0, size).sort((a, b) => a - b);
      const client = clients[Math.floor(rand() * clients.length)];
      await prisma.booking.create({
        data: {
          flightId: flight.id,
          clientId: client.id,
          seats: size,
          seatNumbers: numbers.join(","),
          priceCents: flight.priceCents,
          currency: flight.currency,
          status: rand() < 0.5 ? "paid" : "approved",
          stripePaymentIntentId: null,
        },
      });
      booked += size;
      left -= size;
    }
  }
  console.log(`Filled ${flights.length} flights, ${booked} seats taken.`);
}

main()
  .catch((e) => {
    console.error(e.message ?? e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
