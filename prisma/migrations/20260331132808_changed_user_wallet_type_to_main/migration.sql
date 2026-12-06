/*
  Warnings:

  - The values [USER_WALLET] on the enum `UserWalletType` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "UserWalletType_new" AS ENUM ('MAIN_WALLET', 'SAVING_WALLET');
ALTER TABLE "public"."user_wallets" ALTER COLUMN "type" DROP DEFAULT;
ALTER TABLE "user_wallets" ALTER COLUMN "type" TYPE "UserWalletType_new" USING ("type"::text::"UserWalletType_new");
ALTER TYPE "UserWalletType" RENAME TO "UserWalletType_old";
ALTER TYPE "UserWalletType_new" RENAME TO "UserWalletType";
DROP TYPE "public"."UserWalletType_old";
ALTER TABLE "user_wallets" ALTER COLUMN "type" SET DEFAULT 'MAIN_WALLET';
COMMIT;

-- AlterTable
ALTER TABLE "user_wallets" ALTER COLUMN "type" SET DEFAULT 'MAIN_WALLET';
