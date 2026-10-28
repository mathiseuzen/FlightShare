-- AlterTable
ALTER TABLE "User" ADD COLUMN "licenceExpiresAt" DATETIME;
ALTER TABLE "User" ADD COLUMN "licenceNumber" TEXT;
ALTER TABLE "User" ADD COLUMN "licenceStatus" TEXT;
ALTER TABLE "User" ADD COLUMN "licenceType" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "User_licenceNumber_key" ON "User"("licenceNumber");

