/*
  Warnings:

  - Added the required column `type` to the `bank_accounts` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "BankAccountType" AS ENUM ('CHECKING', 'SAVINGS', 'WALLET', 'VIRTUAL');

-- AlterTable
ALTER TABLE "bank_accounts" ADD COLUMN     "type" "BankAccountType" NOT NULL;
