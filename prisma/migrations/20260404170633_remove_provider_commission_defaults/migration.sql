/*
  Warnings:

  - You are about to drop the `provider_commission_defaults` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "provider_commission_defaults" DROP CONSTRAINT "provider_commission_defaults_providerId_fkey";

-- DropTable
DROP TABLE "provider_commission_defaults";
