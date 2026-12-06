-- AlterTable
ALTER TABLE "provider_bills" ADD COLUMN     "lastSyncedAt" TIMESTAMP(3),
ADD COLUMN     "syncHash" VARCHAR(64);
