/*
  Warnings:

  - You are about to drop the column `preheader` on the `email_templates` table. All the data in the column will be lost.
  - You are about to drop the column `subjectTemplate` on the `email_templates` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "email_templates" DROP COLUMN "preheader",
DROP COLUMN "subjectTemplate";
