-- CreateEnum
CREATE TYPE "VirtualAccountStatus" AS ENUM ('ACTIVE', 'EXPIRED', 'USED');

-- CreateTable
CREATE TABLE "virtual_bank_accounts" (
    "id" TEXT NOT NULL,
    "accountName" TEXT NOT NULL,
    "accountNumber" TEXT NOT NULL,
    "currencyCode" TEXT NOT NULL,
    "expectedAmount" DECIMAL(20,2),
    "reference" TEXT,
    "status" "VirtualAccountStatus" NOT NULL DEFAULT 'ACTIVE',
    "userId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "expiryAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "virtual_bank_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "virtual_bank_accounts_accountNumber_key" ON "virtual_bank_accounts"("accountNumber");

-- CreateIndex
CREATE UNIQUE INDEX "virtual_bank_accounts_providerId_key" ON "virtual_bank_accounts"("providerId");

-- AddForeignKey
ALTER TABLE "virtual_bank_accounts" ADD CONSTRAINT "virtual_bank_accounts_currencyCode_fkey" FOREIGN KEY ("currencyCode") REFERENCES "Currency"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "virtual_bank_accounts" ADD CONSTRAINT "virtual_bank_accounts_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "virtual_bank_accounts" ADD CONSTRAINT "virtual_bank_accounts_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "bank_providers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
