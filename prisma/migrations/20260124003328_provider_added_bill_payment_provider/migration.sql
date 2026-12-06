/*
  Warnings:

  - Added the required column `provider` to the `bill_payment_providers` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "bill_payment_providers" ADD COLUMN     "provider" "ExternalProvider" NOT NULL;
