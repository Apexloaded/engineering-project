-- AlterTable
ALTER TABLE "provider_billers" ADD COLUMN     "lastSyncedAt" TIMESTAMP(3),
ADD COLUMN     "syncHash" VARCHAR(64);
