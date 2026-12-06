-- CreateEnum
CREATE TYPE "SyncStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'COMPLETED', 'FAILED', 'PARTIAL');

-- CreateTable
CREATE TABLE "bill_provider_sync_logs" (
    "id" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "status" "SyncStatus" NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "billersScanned" INTEGER NOT NULL DEFAULT 0,
    "billersCreated" INTEGER NOT NULL DEFAULT 0,
    "billersUpdated" INTEGER NOT NULL DEFAULT 0,
    "billsScanned" INTEGER NOT NULL DEFAULT 0,
    "billsCreated" INTEGER NOT NULL DEFAULT 0,
    "billsUpdated" INTEGER NOT NULL DEFAULT 0,
    "errorCount" INTEGER NOT NULL DEFAULT 0,
    "errorMessage" TEXT,
    "errorDetails" JSONB,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "bill_provider_sync_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "bill_provider_sync_logs_providerId_startedAt_idx" ON "bill_provider_sync_logs"("providerId", "startedAt");

-- CreateIndex
CREATE INDEX "bill_provider_sync_logs_status_idx" ON "bill_provider_sync_logs"("status");

-- AddForeignKey
ALTER TABLE "bill_provider_sync_logs" ADD CONSTRAINT "bill_provider_sync_logs_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "bill_payment_providers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
