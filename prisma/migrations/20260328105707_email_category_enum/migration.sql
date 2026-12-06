/*
  Warnings:

  - Changed the type of `category` on the `email_templates` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- CreateEnum
CREATE TYPE "EmailTemplateCategory" AS ENUM ('auth', 'welcome', 'welcome_premium', 'billing', 'receipt', 'notification', 'support', 'transactional');

-- AlterTable
ALTER TABLE "email_templates" DROP COLUMN "category",
ADD COLUMN     "category" "EmailTemplateCategory" NOT NULL;

-- CreateIndex
CREATE INDEX "idx_template_category" ON "email_templates"("category");
