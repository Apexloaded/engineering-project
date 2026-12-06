/*
  Warnings:

  - You are about to drop the column `creditSystemWalletId` on the `ledger_entries` table. All the data in the column will be lost.
  - You are about to drop the column `creditUserWalletId` on the `ledger_entries` table. All the data in the column will be lost.
  - You are about to drop the column `debitSystemWalletId` on the `ledger_entries` table. All the data in the column will be lost.
  - You are about to drop the column `debitUserWalletId` on the `ledger_entries` table. All the data in the column will be lost.
  - You are about to drop the column `entryType` on the `ledger_entries` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[accountId]` on the table `system_wallets` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[accountId]` on the table `user_wallets` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `creditAccountId` to the `ledger_entries` table without a default value. This is not possible if the table is not empty.
  - Added the required column `debitAccountId` to the `ledger_entries` table without a default value. This is not possible if the table is not empty.
  - Added the required column `accountId` to the `system_wallets` table without a default value. This is not possible if the table is not empty.
  - Added the required column `accountId` to the `user_wallets` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "WalletAccountType" AS ENUM ('USER_WALLET', 'SYSTEM_WALLET');

-- DropForeignKey
ALTER TABLE "ledger_entries" DROP CONSTRAINT "ledger_entries_creditSystemWalletId_fkey";

-- DropForeignKey
ALTER TABLE "ledger_entries" DROP CONSTRAINT "ledger_entries_creditUserWalletId_fkey";

-- DropForeignKey
ALTER TABLE "ledger_entries" DROP CONSTRAINT "ledger_entries_debitSystemWalletId_fkey";

-- DropForeignKey
ALTER TABLE "ledger_entries" DROP CONSTRAINT "ledger_entries_debitUserWalletId_fkey";

-- DropIndex
DROP INDEX "idx_entry_credit_system";

-- DropIndex
DROP INDEX "idx_entry_credit_user";

-- DropIndex
DROP INDEX "idx_entry_debit_system";

-- DropIndex
DROP INDEX "idx_entry_debit_user";

-- AlterTable
ALTER TABLE "ledger_entries" DROP COLUMN "creditSystemWalletId",
DROP COLUMN "creditUserWalletId",
DROP COLUMN "debitSystemWalletId",
DROP COLUMN "debitUserWalletId",
DROP COLUMN "entryType",
ADD COLUMN     "creditAccountId" TEXT NOT NULL,
ADD COLUMN     "debitAccountId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "system_wallets" ADD COLUMN     "accountId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "user_wallets" ADD COLUMN     "accountId" TEXT NOT NULL;

-- DropEnum
DROP TYPE "EntryType";

-- CreateTable
CREATE TABLE "accounts" (
    "id" TEXT NOT NULL,
    "type" "WalletAccountType" NOT NULL,
    "currencyCode" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "userWalletId" TEXT,
    "systemWalletId" TEXT,

    CONSTRAINT "accounts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "accounts_userWalletId_key" ON "accounts"("userWalletId");

-- CreateIndex
CREATE UNIQUE INDEX "accounts_systemWalletId_key" ON "accounts"("systemWalletId");

-- CreateIndex
CREATE INDEX "idx_account_type" ON "accounts"("type");

-- CreateIndex
CREATE INDEX "idx_account_currency" ON "accounts"("currencyCode");

-- CreateIndex
CREATE INDEX "idx_entry_debit_account" ON "ledger_entries"("debitAccountId");

-- CreateIndex
CREATE INDEX "idx_entry_credit_account" ON "ledger_entries"("creditAccountId");

-- CreateIndex
CREATE UNIQUE INDEX "system_wallets_accountId_key" ON "system_wallets"("accountId");

-- CreateIndex
CREATE UNIQUE INDEX "user_wallets_accountId_key" ON "user_wallets"("accountId");

-- AddForeignKey
ALTER TABLE "user_wallets" ADD CONSTRAINT "user_wallets_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "system_wallets" ADD CONSTRAINT "system_wallets_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_currencyCode_fkey" FOREIGN KEY ("currencyCode") REFERENCES "currencies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ledger_entries" ADD CONSTRAINT "ledger_entries_debitAccountId_fkey" FOREIGN KEY ("debitAccountId") REFERENCES "accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ledger_entries" ADD CONSTRAINT "ledger_entries_creditAccountId_fkey" FOREIGN KEY ("creditAccountId") REFERENCES "accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
