/*
  Warnings:

  - A unique constraint covering the columns `[externalId]` on the table `virtual_bank_accounts` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `externalId` to the `virtual_bank_accounts` table without a default value. This is not possible if the table is not empty.

*/
-- AlterEnum
ALTER TYPE "VirtualAccountStatus" ADD VALUE 'INACTIVE';

-- AlterTable
ALTER TABLE "virtual_bank_accounts" ADD COLUMN     "externalId" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "virtual_bank_accounts_externalId_key" ON "virtual_bank_accounts"("externalId");
