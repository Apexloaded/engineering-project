/*
  Warnings:

  - The `environment` column on the `bill_payment_provider_configs` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `environment` column on the `channel_provider_configs` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `environment` column on the `payment_provider_configs` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- CreateEnum
CREATE TYPE "BankApiProvider" AS ENUM ('SAFE_HAVEN');

-- CreateEnum
CREATE TYPE "BankAccountPurpose" AS ENUM ('FLOATING', 'EXPENSE', 'SETTLEMENT', 'RESERVE');

-- CreateEnum
CREATE TYPE "Environment" AS ENUM ('SANDBOX', 'PRODUCTION');

-- AlterTable
ALTER TABLE "bill_payment_provider_configs" DROP COLUMN "environment",
ADD COLUMN     "environment" "Environment" NOT NULL DEFAULT 'SANDBOX';

-- AlterTable
ALTER TABLE "channel_provider_configs" DROP COLUMN "environment",
ADD COLUMN     "environment" "Environment" NOT NULL DEFAULT 'SANDBOX';

-- AlterTable
ALTER TABLE "payment_provider_configs" DROP COLUMN "environment",
ADD COLUMN     "environment" "Environment" NOT NULL DEFAULT 'SANDBOX';

-- DropEnum
DROP TYPE "ProviderEnvironment";

-- CreateTable
CREATE TABLE "bank_providers" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "provider" "BankApiProvider" NOT NULL,
    "supportsVirtualAccounts" BOOLEAN NOT NULL DEFAULT false,
    "supportsWebhooks" BOOLEAN NOT NULL DEFAULT true,
    "supportsBalanceQuery" BOOLEAN NOT NULL DEFAULT true,
    "supportsStatements" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "bank_providers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bank_accounts" (
    "id" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "accountName" TEXT NOT NULL,
    "accountNumber" TEXT NOT NULL,
    "currencyCode" TEXT NOT NULL,
    "purpose" "BankAccountPurpose" NOT NULL,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "bank_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bank_provider_configs" (
    "id" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "environment" "Environment" NOT NULL,
    "apiKey" TEXT,
    "secretKey" TEXT,
    "baseUrl" TEXT NOT NULL,
    "merchantId" TEXT,
    "webhookSecret" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "bank_provider_configs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "bank_providers_name_key" ON "bank_providers"("name");

-- CreateIndex
CREATE UNIQUE INDEX "bank_providers_slug_key" ON "bank_providers"("slug");

-- CreateIndex
CREATE INDEX "bank_providers_isActive_idx" ON "bank_providers"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "bank_accounts_accountNumber_key" ON "bank_accounts"("accountNumber");

-- CreateIndex
CREATE INDEX "bank_accounts_purpose_idx" ON "bank_accounts"("purpose");

-- CreateIndex
CREATE INDEX "bank_accounts_isActive_idx" ON "bank_accounts"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "bank_accounts_providerId_purpose_isDefault_key" ON "bank_accounts"("providerId", "purpose", "isDefault");

-- CreateIndex
CREATE UNIQUE INDEX "bank_provider_configs_providerId_environment_key" ON "bank_provider_configs"("providerId", "environment");

-- CreateIndex
CREATE INDEX "bill_payment_provider_configs_environment_idx" ON "bill_payment_provider_configs"("environment");

-- CreateIndex
CREATE UNIQUE INDEX "bill_payment_provider_configs_providerId_environment_key" ON "bill_payment_provider_configs"("providerId", "environment");

-- CreateIndex
CREATE INDEX "channel_provider_configs_environment_idx" ON "channel_provider_configs"("environment");

-- CreateIndex
CREATE UNIQUE INDEX "channel_provider_configs_providerId_environment_key" ON "channel_provider_configs"("providerId", "environment");

-- CreateIndex
CREATE INDEX "payment_provider_configs_environment_idx" ON "payment_provider_configs"("environment");

-- CreateIndex
CREATE UNIQUE INDEX "payment_provider_configs_providerId_environment_key" ON "payment_provider_configs"("providerId", "environment");

-- AddForeignKey
ALTER TABLE "bank_accounts" ADD CONSTRAINT "bank_accounts_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "bank_providers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bank_accounts" ADD CONSTRAINT "bank_accounts_currencyCode_fkey" FOREIGN KEY ("currencyCode") REFERENCES "Currency"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bank_provider_configs" ADD CONSTRAINT "bank_provider_configs_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "bank_providers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
