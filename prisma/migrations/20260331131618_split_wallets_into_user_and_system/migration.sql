/*
  Warnings:

  - You are about to drop the column `walletId` on the `daily_limits` table. All the data in the column will be lost.
  - You are about to drop the column `creditWalletId` on the `ledger_entries` table. All the data in the column will be lost.
  - You are about to drop the column `debitWalletId` on the `ledger_entries` table. All the data in the column will be lost.
  - You are about to drop the `wallets` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[userWalletId,date]` on the table `daily_limits` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `userWalletId` to the `daily_limits` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "SystemWalletType" AS ENUM ('COLLECTION', 'PROVIDER_FEE_EXPENSE', 'PLATFORM_REVENUE', 'PLATFORM_RESERVE', 'ESCROW', 'SETTLEMENT', 'BILLER', 'SUSPENSE');

-- CreateEnum
CREATE TYPE "UserWalletType" AS ENUM ('USER_WALLET', 'SAVING_WALLET');

-- DropForeignKey
ALTER TABLE "ledger_entries" DROP CONSTRAINT "ledger_entries_creditWalletId_fkey";

-- DropForeignKey
ALTER TABLE "ledger_entries" DROP CONSTRAINT "ledger_entries_debitWalletId_fkey";

-- DropForeignKey
ALTER TABLE "wallets" DROP CONSTRAINT "wallets_currencyCode_fkey";

-- DropForeignKey
ALTER TABLE "wallets" DROP CONSTRAINT "wallets_userId_fkey";

-- DropIndex
DROP INDEX "daily_limits_walletId_date_key";

-- DropIndex
DROP INDEX "daily_limits_walletId_idx";

-- DropIndex
DROP INDEX "idx_entry_credit";

-- DropIndex
DROP INDEX "idx_entry_debit";

-- AlterTable
ALTER TABLE "daily_limits" DROP COLUMN "walletId",
ADD COLUMN     "userWalletId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "ledger_entries" DROP COLUMN "creditWalletId",
DROP COLUMN "debitWalletId",
ADD COLUMN     "creditSystemWalletId" TEXT,
ADD COLUMN     "creditUserWalletId" TEXT,
ADD COLUMN     "debitSystemWalletId" TEXT,
ADD COLUMN     "debitUserWalletId" TEXT;

-- DropTable
DROP TABLE "wallets";

-- DropEnum
DROP TYPE "AccountType";

-- CreateTable
CREATE TABLE "user_wallets" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "UserWalletType" NOT NULL DEFAULT 'USER_WALLET',
    "cachedBalance" DECIMAL(20,8) NOT NULL DEFAULT 0,
    "lastSyncedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" "WalletStatus" NOT NULL DEFAULT 'ACTIVE',
    "frozenAt" TIMESTAMP(3),
    "frozenReason" TEXT,
    "dailyDebitLimit" DECIMAL(20,2) NOT NULL DEFAULT 1000000,
    "dailyCreditLimit" DECIMAL(20,2) NOT NULL DEFAULT 5000000,
    "currencyCode" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_wallets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "system_wallets" (
    "id" TEXT NOT NULL,
    "type" "SystemWalletType" NOT NULL,
    "cachedBalance" DECIMAL(20,8) NOT NULL DEFAULT 0,
    "lastSyncedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" "WalletStatus" NOT NULL DEFAULT 'ACTIVE',
    "frozenAt" TIMESTAMP(3),
    "frozenReason" TEXT,
    "provider" "ExternalProvider",
    "currencyCode" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "system_wallets_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_user_wallet_user" ON "user_wallets"("userId");

-- CreateIndex
CREATE INDEX "idx_user_wallet_currency" ON "user_wallets"("currencyCode");

-- CreateIndex
CREATE INDEX "idx_user_wallet_status" ON "user_wallets"("status");

-- CreateIndex
CREATE UNIQUE INDEX "user_wallets_userId_currencyCode_type_key" ON "user_wallets"("userId", "currencyCode", "type");

-- CreateIndex
CREATE INDEX "idx_system_wallet_type" ON "system_wallets"("type");

-- CreateIndex
CREATE INDEX "idx_system_wallet_currency" ON "system_wallets"("currencyCode");

-- CreateIndex
CREATE INDEX "idx_system_wallet_status" ON "system_wallets"("status");

-- CreateIndex
CREATE INDEX "idx_system_wallet_provider" ON "system_wallets"("provider");

-- CreateIndex
CREATE UNIQUE INDEX "system_wallets_type_currencyCode_provider_key" ON "system_wallets"("type", "currencyCode", "provider");

-- CreateIndex
CREATE INDEX "idx_daily_limit_wallet" ON "daily_limits"("userWalletId");

-- CreateIndex
CREATE UNIQUE INDEX "daily_limits_userWalletId_date_key" ON "daily_limits"("userWalletId", "date");

-- CreateIndex
CREATE INDEX "idx_entry_debit_user" ON "ledger_entries"("debitUserWalletId");

-- CreateIndex
CREATE INDEX "idx_entry_credit_user" ON "ledger_entries"("creditUserWalletId");

-- CreateIndex
CREATE INDEX "idx_entry_debit_system" ON "ledger_entries"("debitSystemWalletId");

-- CreateIndex
CREATE INDEX "idx_entry_credit_system" ON "ledger_entries"("creditSystemWalletId");

-- AddForeignKey
ALTER TABLE "user_wallets" ADD CONSTRAINT "user_wallets_currencyCode_fkey" FOREIGN KEY ("currencyCode") REFERENCES "currencies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_wallets" ADD CONSTRAINT "user_wallets_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "system_wallets" ADD CONSTRAINT "system_wallets_currencyCode_fkey" FOREIGN KEY ("currencyCode") REFERENCES "currencies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ledger_entries" ADD CONSTRAINT "ledger_entries_debitUserWalletId_fkey" FOREIGN KEY ("debitUserWalletId") REFERENCES "user_wallets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ledger_entries" ADD CONSTRAINT "ledger_entries_debitSystemWalletId_fkey" FOREIGN KEY ("debitSystemWalletId") REFERENCES "system_wallets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ledger_entries" ADD CONSTRAINT "ledger_entries_creditUserWalletId_fkey" FOREIGN KEY ("creditUserWalletId") REFERENCES "user_wallets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ledger_entries" ADD CONSTRAINT "ledger_entries_creditSystemWalletId_fkey" FOREIGN KEY ("creditSystemWalletId") REFERENCES "system_wallets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "daily_limits" ADD CONSTRAINT "daily_limits_userWalletId_fkey" FOREIGN KEY ("userWalletId") REFERENCES "user_wallets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- RenameIndex
ALTER INDEX "daily_limits_date_idx" RENAME TO "idx_daily_limit_date";
