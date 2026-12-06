/*
  Warnings:

  - You are about to drop the column `paymentMethodId` on the `bill_payments` table. All the data in the column will be lost.
  - You are about to drop the column `paymentProviderId` on the `currencies` table. All the data in the column will be lost.
  - You are about to drop the column `paymentConfigId` on the `transactions` table. All the data in the column will be lost.
  - You are about to drop the column `paymentMethod` on the `transactions` table. All the data in the column will be lost.
  - You are about to drop the column `paymentMethodId` on the `transactions` table. All the data in the column will be lost.
  - You are about to drop the `payment_methods` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `payment_provider_configs` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `payment_providers` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "bill_payments" DROP CONSTRAINT "bill_payments_paymentMethodId_fkey";

-- DropForeignKey
ALTER TABLE "currencies" DROP CONSTRAINT "currencies_paymentProviderId_fkey";

-- DropForeignKey
ALTER TABLE "payment_methods" DROP CONSTRAINT "payment_methods_userId_fkey";

-- DropForeignKey
ALTER TABLE "payment_provider_configs" DROP CONSTRAINT "payment_provider_configs_providerId_fkey";

-- DropForeignKey
ALTER TABLE "transactions" DROP CONSTRAINT "transactions_paymentConfigId_fkey";

-- DropIndex
DROP INDEX "transactions_paymentConfigId_idx";

-- AlterTable
ALTER TABLE "bill_payments" DROP COLUMN "paymentMethodId";

-- AlterTable
ALTER TABLE "currencies" DROP COLUMN "paymentProviderId";

-- AlterTable
ALTER TABLE "transactions" DROP COLUMN "paymentConfigId",
DROP COLUMN "paymentMethod",
DROP COLUMN "paymentMethodId",
ADD COLUMN     "bankConfigId" TEXT;

-- DropTable
DROP TABLE "payment_methods";

-- DropTable
DROP TABLE "payment_provider_configs";

-- DropTable
DROP TABLE "payment_providers";

-- DropEnum
DROP TYPE "PaymentMethodType";

-- CreateIndex
CREATE INDEX "transactions_bankConfigId_idx" ON "transactions"("bankConfigId");

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_bankConfigId_fkey" FOREIGN KEY ("bankConfigId") REFERENCES "bank_provider_configs"("id") ON DELETE SET NULL ON UPDATE CASCADE;
