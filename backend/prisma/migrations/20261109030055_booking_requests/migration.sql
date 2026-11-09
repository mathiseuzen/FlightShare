/*
  Warnings:

  - You are about to drop the column `holdExpiresAt` on the `Booking` table. All the data in the column will be lost.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Booking" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "flightId" INTEGER NOT NULL,
    "clientId" INTEGER NOT NULL,
    "seats" INTEGER NOT NULL,
    "priceCents" INTEGER NOT NULL,
    "currency" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "refundStatus" TEXT NOT NULL DEFAULT 'not_required',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Booking_flightId_fkey" FOREIGN KEY ("flightId") REFERENCES "Flight" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Booking_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Booking" ("clientId", "createdAt", "currency", "flightId", "id", "priceCents", "refundStatus", "seats", "status") SELECT "clientId", "createdAt", "currency", "flightId", "id", "priceCents", "refundStatus", "seats", "status" FROM "Booking";
DROP TABLE "Booking";
ALTER TABLE "new_Booking" RENAME TO "Booking";
-- Old hold statuses map to the new request statuses.
UPDATE "Booking" SET "status" = CASE "status" WHEN 'held' THEN 'pending' WHEN 'confirmed' THEN 'approved' WHEN 'expired' THEN 'cancelled' ELSE "status" END;
CREATE INDEX "Booking_flightId_status_idx" ON "Booking"("flightId", "status");
CREATE INDEX "Booking_clientId_idx" ON "Booking"("clientId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
