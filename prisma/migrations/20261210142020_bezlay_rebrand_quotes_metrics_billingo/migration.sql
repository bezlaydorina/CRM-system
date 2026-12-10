/*
  Warnings:

  - You are about to drop the column `package` on the `Account` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Account" DROP COLUMN "package",
ALTER COLUMN "lifecycleStage" SET DEFAULT 'KAPCSOLATFELVETEL';

-- AlterTable
ALTER TABLE "Payment" ADD COLUMN     "billingoInvoiceId" TEXT,
ADD COLUMN     "billingoInvoiceNumber" TEXT,
ADD COLUMN     "billingoPdfUrl" TEXT,
ADD COLUMN     "paidAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "Quote" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'SENT',
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "respondedAt" TIMESTAMP(3),

    CONSTRAINT "Quote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AccountMetric" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "websiteVisitors" INTEGER,
    "webshopOrders" INTEGER,
    "webshopRevenue" DOUBLE PRECISION,
    "automationRuns" INTEGER,
    "note" TEXT,
    "recordedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AccountMetric_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AccountMetric_accountId_period_key" ON "AccountMetric"("accountId", "period");

-- AddForeignKey
ALTER TABLE "Quote" ADD CONSTRAINT "Quote_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Quote" ADD CONSTRAINT "Quote_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "TeamMember"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AccountMetric" ADD CONSTRAINT "AccountMetric_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AccountMetric" ADD CONSTRAINT "AccountMetric_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "TeamMember"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- DataMigration: "CSM" szerepkör és életciklus-szakasz átnevezése a Bezlay Solutions rebrand részeként
UPDATE "Account" SET "lifecycleStage" = 'KAPCSOLATFELVETEL' WHERE "lifecycleStage" = 'CSM_CONTACT';
UPDATE "TeamMember" SET "jobRole" = 'Ügyfélfelelős' WHERE "jobRole" = 'CSM';
UPDATE "TeamAssignment" SET "role" = 'Ügyfélfelelős' WHERE "role" = 'CSM';
