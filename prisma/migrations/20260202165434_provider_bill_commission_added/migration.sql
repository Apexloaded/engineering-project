-- AlterTable
ALTER TABLE "provider_bills" ADD COLUMN     "commission" DECIMAL(10,2) NOT NULL DEFAULT 0.00,
ADD COLUMN     "commissionType" TEXT NOT NULL DEFAULT 'PERCENTAGE';
