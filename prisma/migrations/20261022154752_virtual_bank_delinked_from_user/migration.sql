/*
  Warnings:

  - You are about to drop the column `userId` on the `virtual_bank_accounts` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "virtual_bank_accounts" DROP CONSTRAINT "virtual_bank_accounts_userId_fkey";

-- AlterTable
ALTER TABLE "virtual_bank_accounts" DROP COLUMN "userId";
