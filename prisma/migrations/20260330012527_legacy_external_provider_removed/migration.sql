/*
  Warnings:

  - The values [PAGA,FLUTTERWAVE,PAYSTACK,STRIPE,PAYPAL] on the enum `ExternalProvider` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
ALTER TYPE "AccountType" ADD VALUE 'BILLER_WALLET';

-- AlterEnum
BEGIN;
CREATE TYPE "ExternalProvider_new" AS ENUM ('RELOADLY', 'KUDA', 'SAFE_HAVEN');
ALTER TABLE "bill_payment_providers" ALTER COLUMN "provider" TYPE "ExternalProvider_new" USING ("provider"::text::"ExternalProvider_new");
ALTER TABLE "provider_billers" ALTER COLUMN "provider" TYPE "ExternalProvider_new" USING ("provider"::text::"ExternalProvider_new");
ALTER TABLE "payment_providers" ALTER COLUMN "provider" TYPE "ExternalProvider_new" USING ("provider"::text::"ExternalProvider_new");
ALTER TABLE "payment_methods" ALTER COLUMN "provider" TYPE "ExternalProvider_new" USING ("provider"::text::"ExternalProvider_new");
ALTER TABLE "auth_sessions" ALTER COLUMN "provider" TYPE "ExternalProvider_new" USING ("provider"::text::"ExternalProvider_new");
ALTER TYPE "ExternalProvider" RENAME TO "ExternalProvider_old";
ALTER TYPE "ExternalProvider_new" RENAME TO "ExternalProvider";
DROP TYPE "public"."ExternalProvider_old";
COMMIT;
