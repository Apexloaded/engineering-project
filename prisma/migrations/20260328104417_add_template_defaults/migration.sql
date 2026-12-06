/*
  Warnings:

  - Made the column `category` on table `email_templates` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "email_templates" ADD COLUMN     "isDefault" BOOLEAN NOT NULL DEFAULT false,
ALTER COLUMN "category" SET NOT NULL;

-- CreateIndex
CREATE INDEX "idx_template_default" ON "email_templates"("isDefault");
