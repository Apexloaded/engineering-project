-- DropForeignKey
ALTER TABLE "billers" DROP CONSTRAINT "billers_currencyCode_fkey";

-- AlterTable
ALTER TABLE "billers" ALTER COLUMN "currencyCode" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "billers" ADD CONSTRAINT "billers_currencyCode_fkey" FOREIGN KEY ("currencyCode") REFERENCES "Currency"("code") ON DELETE SET NULL ON UPDATE CASCADE;
