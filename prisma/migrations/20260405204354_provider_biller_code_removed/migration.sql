/*
  Warnings:

  - You are about to drop the column `providerBillCode` on the `provider_billers` table. All the data in the column will be lost.
  - You are about to drop the column `providerBillId` on the `provider_billers` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[providerBillerId]` on the table `provider_billers` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[billerId,providerBillerId,configId]` on the table `provider_billers` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `providerBillerId` to the `provider_billers` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "provider_billers_billerId_isActive_providerBillId_idx";

-- DropIndex
DROP INDEX "provider_billers_billerId_providerBillId_providerBillCode_c_key";

-- DropIndex
DROP INDEX "provider_billers_providerBillId_key";

-- AlterTable
ALTER TABLE "provider_billers" DROP COLUMN "providerBillCode",
DROP COLUMN "providerBillId",
ADD COLUMN     "providerBillerId" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "provider_billers_providerBillerId_key" ON "provider_billers"("providerBillerId");

-- CreateIndex
CREATE INDEX "provider_billers_billerId_isActive_providerBillerId_idx" ON "provider_billers"("billerId", "isActive", "providerBillerId");

-- CreateIndex
CREATE UNIQUE INDEX "provider_billers_billerId_providerBillerId_configId_key" ON "provider_billers"("billerId", "providerBillerId", "configId");
