/*
  Warnings:

  - The values [BILLER_WALLET] on the enum `AccountType` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "AccountType_new" AS ENUM ('USER_WALLET', 'COLLECTION', 'PLATFORM_FEE', 'PLATFORM_RESERVE', 'ESCROW', 'SETTLEMENT', 'BILLER', 'SUSPENSE');
ALTER TABLE "public"."wallets" ALTER COLUMN "accountType" DROP DEFAULT;
ALTER TABLE "wallets" ALTER COLUMN "accountType" TYPE "AccountType_new" USING ("accountType"::text::"AccountType_new");
ALTER TYPE "AccountType" RENAME TO "AccountType_old";
ALTER TYPE "AccountType_new" RENAME TO "AccountType";
DROP TYPE "public"."AccountType_old";
ALTER TABLE "wallets" ALTER COLUMN "accountType" SET DEFAULT 'USER_WALLET';
COMMIT;
