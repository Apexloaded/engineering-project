/*
  Warnings:

  - A unique constraint covering the columns `[providerId,purpose,environment,isDefault]` on the table `bank_accounts` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "bank_accounts_providerId_purpose_isDefault_key";

-- CreateIndex
CREATE UNIQUE INDEX "bank_accounts_providerId_purpose_environment_isDefault_key" ON "bank_accounts"("providerId", "purpose", "environment", "isDefault");
