-- CreateTable
CREATE TABLE "provider_commission_defaults" (
    "id" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "category" "BillCategoryType" NOT NULL,
    "rate" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "type" TEXT NOT NULL DEFAULT 'PERCENTAGE',
    "cap" DECIMAL(10,2),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "provider_commission_defaults_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "provider_commission_defaults_providerId_idx" ON "provider_commission_defaults"("providerId");

-- CreateIndex
CREATE UNIQUE INDEX "provider_commission_defaults_providerId_category_key" ON "provider_commission_defaults"("providerId", "category");

-- AddForeignKey
ALTER TABLE "provider_commission_defaults" ADD CONSTRAINT "provider_commission_defaults_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "bill_payment_providers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
