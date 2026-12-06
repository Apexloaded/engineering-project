/*
  Warnings:

  - The values [CHECKING,WALLET,VIRTUAL] on the enum `BankAccountType` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "BankAccountType_new" AS ENUM ('CURRENT', 'SAVINGS');
ALTER TABLE "bank_accounts" ALTER COLUMN "type" TYPE "BankAccountType_new" USING ("type"::text::"BankAccountType_new");
ALTER TYPE "BankAccountType" RENAME TO "BankAccountType_old";
ALTER TYPE "BankAccountType_new" RENAME TO "BankAccountType";
DROP TYPE "public"."BankAccountType_old";
COMMIT;
