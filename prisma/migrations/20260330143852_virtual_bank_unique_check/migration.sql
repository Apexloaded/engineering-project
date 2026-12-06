/*
  Warnings:

  - A unique constraint covering the columns `[externalId,bankCode,accountNumber]` on the table `virtual_bank_accounts` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "virtual_bank_accounts_providerId_key";

-- CreateIndex
CREATE UNIQUE INDEX "virtual_bank_accounts_externalId_bankCode_accountNumber_key" ON "virtual_bank_accounts"("externalId", "bankCode", "accountNumber");
