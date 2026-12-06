/*
  Warnings:

  - You are about to drop the column `providerCode` on the `provider_bills` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[providerBillId]` on the table `provider_bills` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `providerBillId` to the `provider_bills` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "provider_bills" DROP COLUMN "providerCode",
ADD COLUMN     "providerBillCode" TEXT,
ADD COLUMN     "providerBillId" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "provider_bills_providerBillId_key" ON "provider_bills"("providerBillId");
