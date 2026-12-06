/*
  Warnings:

  - Added the required column `provider` to the `payment_providers` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "payment_providers" ADD COLUMN     "provider" "ExternalProvider" NOT NULL;
