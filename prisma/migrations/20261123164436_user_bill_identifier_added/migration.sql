/*
  Warnings:

  - You are about to drop the column `accountNumber` on the `beneficiaries` table. All the data in the column will be lost.
  - You are about to drop the column `email` on the `beneficiaries` table. All the data in the column will be lost.
  - You are about to drop the column `meterNumber` on the `beneficiaries` table. All the data in the column will be lost.
  - You are about to drop the column `phoneNumber` on the `beneficiaries` table. All the data in the column will be lost.
  - You are about to drop the column `smartCardNumber` on the `beneficiaries` table. All the data in the column will be lost.
  - You are about to drop the column `accountNumber` on the `user_bills` table. All the data in the column will be lost.
  - You are about to drop the column `meterNumber` on the `user_bills` table. All the data in the column will be lost.
  - You are about to drop the column `recipientEmail` on the `user_bills` table. All the data in the column will be lost.
  - You are about to drop the column `recipientPhone` on the `user_bills` table. All the data in the column will be lost.
  - You are about to drop the column `smartCardNumber` on the `user_bills` table. All the data in the column will be lost.

*/
-- CreateEnum
CREATE TYPE "BeneficiaryIdentifierType" AS ENUM ('ACCOUNT_NUMBER', 'METER_NUMBER', 'SMART_CARD_NUMBER', 'PHONE', 'FIBRE_X_ID', 'EMAIL');

-- CreateEnum
CREATE TYPE "UserBillOrigin" AS ENUM ('SELF', 'GIFT', 'REQUEST');

-- AlterTable
ALTER TABLE "beneficiaries" DROP COLUMN "accountNumber",
DROP COLUMN "email",
DROP COLUMN "meterNumber",
DROP COLUMN "phoneNumber",
DROP COLUMN "smartCardNumber",
ADD COLUMN     "identifier" TEXT,
ADD COLUMN     "identifierType" "BeneficiaryIdentifierType";

-- AlterTable
ALTER TABLE "user_bills" DROP COLUMN "accountNumber",
DROP COLUMN "meterNumber",
DROP COLUMN "recipientEmail",
DROP COLUMN "recipientPhone",
DROP COLUMN "smartCardNumber",
ADD COLUMN     "identifier" TEXT,
ADD COLUMN     "identifierType" "BeneficiaryIdentifierType",
ADD COLUMN     "origin" "UserBillOrigin" NOT NULL DEFAULT 'SELF';
