/*
  Warnings:

  - A unique constraint covering the columns `[providerBillId]` on the table `provider_billers` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "provider_billers_providerBillId_key" ON "provider_billers"("providerBillId");
