/*
  Warnings:

  - A unique constraint covering the columns `[virtualAccountId]` on the table `user_wallets` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "user_wallets" ADD COLUMN     "virtualAccountId" TEXT;

-- AlterTable
ALTER TABLE "virtual_bank_accounts" ADD COLUMN     "walletId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "user_wallets_virtualAccountId_key" ON "user_wallets"("virtualAccountId");

-- AddForeignKey
ALTER TABLE "user_wallets" ADD CONSTRAINT "user_wallets_virtualAccountId_fkey" FOREIGN KEY ("virtualAccountId") REFERENCES "virtual_bank_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
