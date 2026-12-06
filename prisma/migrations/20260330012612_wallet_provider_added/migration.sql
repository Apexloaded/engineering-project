/*
  Warnings:

  - A unique constraint covering the columns `[currencyCode,provider]` on the table `wallets` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "wallets" ADD COLUMN     "provider" "ExternalProvider",
ALTER COLUMN "userId" DROP NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "wallets_currencyCode_provider_key" ON "wallets"("currencyCode", "provider");
