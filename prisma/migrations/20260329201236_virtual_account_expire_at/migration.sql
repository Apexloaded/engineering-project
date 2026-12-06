/*
  Warnings:

  - You are about to drop the column `expiryAt` on the `virtual_bank_accounts` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "virtual_bank_accounts" DROP COLUMN "expiryAt",
ADD COLUMN     "expireAt" TIMESTAMP(3);
