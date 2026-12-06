-- DropForeignKey
ALTER TABLE "bank_accounts" DROP CONSTRAINT "bank_accounts_providerId_fkey";

-- DropForeignKey
ALTER TABLE "bank_provider_configs" DROP CONSTRAINT "bank_provider_configs_providerId_fkey";

-- AddForeignKey
ALTER TABLE "bank_accounts" ADD CONSTRAINT "bank_accounts_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "bank_providers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bank_provider_configs" ADD CONSTRAINT "bank_provider_configs_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "bank_providers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
