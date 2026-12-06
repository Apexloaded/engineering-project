/*
  Warnings:

  - The `identifierType` column on the `beneficiaries` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - You are about to drop the column `accountNumber` on the `bill_payments` table. All the data in the column will be lost.
  - You are about to drop the column `meterNumber` on the `bill_payments` table. All the data in the column will be lost.
  - You are about to drop the column `recipientEmail` on the `bill_payments` table. All the data in the column will be lost.
  - You are about to drop the column `recipientPhone` on the `bill_payments` table. All the data in the column will be lost.
  - You are about to drop the column `smartCardNumber` on the `bill_payments` table. All the data in the column will be lost.
  - The `identifierType` column on the `user_bills` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- CreateEnum
CREATE TYPE "BillIdentifierType" AS ENUM ('ACCOUNT_NUMBER', 'METER_NUMBER', 'SMART_CARD_NUMBER', 'PHONE', 'FIBRE_X_ID', 'EMAIL');

-- AlterTable
ALTER TABLE "beneficiaries" DROP COLUMN "identifierType",
ADD COLUMN     "identifierType" "BillIdentifierType";

-- AlterTable
ALTER TABLE "bill_payments" DROP COLUMN "accountNumber",
DROP COLUMN "meterNumber",
DROP COLUMN "recipientEmail",
DROP COLUMN "recipientPhone",
DROP COLUMN "smartCardNumber",
ADD COLUMN     "identifier" TEXT,
ADD COLUMN     "identifierType" "BillIdentifierType";

-- AlterTable
ALTER TABLE "user_bills" DROP COLUMN "identifierType",
ADD COLUMN     "identifierType" "BillIdentifierType";

-- DropEnum
DROP TYPE "BeneficiaryIdentifierType";
