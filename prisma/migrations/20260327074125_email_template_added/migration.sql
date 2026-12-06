/*
  Warnings:

  - You are about to drop the column `template` on the `email_logs` table. All the data in the column will be lost.

*/
-- CreateEnum
CREATE TYPE "TemplateStatus" AS ENUM ('DRAFT', 'ACTIVE', 'PAUSED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "VersionStatus" AS ENUM ('DRAFT', 'TESTING', 'APPROVED', 'LIVE', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "VariantType" AS ENUM ('SUBJECT_LINE', 'CTA_BUTTON', 'CONTENT', 'SENDER_NAME', 'SEND_TIME', 'TONE', 'LAYOUT');

-- CreateEnum
CREATE TYPE "VariantStatus" AS ENUM ('DRAFT', 'RUNNING', 'PAUSED', 'COMPLETED', 'ARCHIVED');

-- DropIndex
DROP INDEX "idx_email_log_template";

-- AlterTable
ALTER TABLE "email_logs" DROP COLUMN "template",
ADD COLUMN     "templateId" TEXT,
ADD COLUMN     "variantId" TEXT;

-- DropEnum
DROP TYPE "EmailTemplate";

-- CreateTable
CREATE TABLE "email_templates" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "description" TEXT,
    "category" VARCHAR(100),
    "status" "TemplateStatus" NOT NULL DEFAULT 'DRAFT',
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "currentVersionId" TEXT,
    "subjectTemplate" VARCHAR(500) NOT NULL,
    "preheader" VARCHAR(255),
    "requiredVariables" JSONB,
    "optionalVariables" JSONB,
    "tags" TEXT[],
    "sendCount" INTEGER NOT NULL DEFAULT 0,
    "openRate" DECIMAL(5,2),
    "clickRate" DECIMAL(5,2),
    "bounceRate" DECIMAL(5,2),
    "complaintRate" DECIMAL(5,2),
    "createdBy" TEXT,
    "updatedBy" TEXT,
    "archivedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "previewUrl" TEXT,

    CONSTRAINT "email_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "email_template_versions" (
    "id" TEXT NOT NULL,
    "templateId" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "subject" VARCHAR(500) NOT NULL,
    "body" TEXT NOT NULL,
    "plainText" TEXT,
    "preheader" VARCHAR(255),
    "metadata" JSONB,
    "isValid" BOOLEAN NOT NULL DEFAULT false,
    "validationError" TEXT,
    "lastValidatedAt" TIMESTAMP(3),
    "status" "VersionStatus" NOT NULL DEFAULT 'DRAFT',
    "testedAt" TIMESTAMP(3),
    "approvedAt" TIMESTAMP(3),
    "approvedBy" TEXT,
    "productionStartAt" TIMESTAMP(3),
    "productionEndAt" TIMESTAMP(3),
    "sendCount" INTEGER NOT NULL DEFAULT 0,
    "openCount" INTEGER NOT NULL DEFAULT 0,
    "clickCount" INTEGER NOT NULL DEFAULT 0,
    "bounceCount" INTEGER NOT NULL DEFAULT 0,
    "complaintCount" INTEGER NOT NULL DEFAULT 0,
    "unsubscribeCount" INTEGER NOT NULL DEFAULT 0,
    "changeLog" TEXT,
    "madeBy" TEXT,
    "madeAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "email_template_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "email_template_variants" (
    "id" TEXT NOT NULL,
    "templateId" TEXT NOT NULL,
    "versionId" TEXT NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "description" TEXT,
    "variantType" "VariantType" NOT NULL,
    "subject" VARCHAR(500),
    "body" TEXT,
    "plainText" TEXT,
    "trafficPercentage" DECIMAL(3,1) NOT NULL DEFAULT 0,
    "isControl" BOOLEAN NOT NULL DEFAULT false,
    "status" "VariantStatus" NOT NULL DEFAULT 'DRAFT',
    "startedAt" TIMESTAMP(3),
    "endedAt" TIMESTAMP(3),
    "winnerAt" TIMESTAMP(3),
    "sendCount" INTEGER NOT NULL DEFAULT 0,
    "openCount" INTEGER NOT NULL DEFAULT 0,
    "clickCount" INTEGER NOT NULL DEFAULT 0,
    "conversionCount" INTEGER NOT NULL DEFAULT 0,
    "openRate" DECIMAL(5,2),
    "clickRate" DECIMAL(5,2),
    "conversionRate" DECIMAL(5,2),
    "isSignificant" BOOLEAN,
    "confidenceLevel" DECIMAL(3,2),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "email_template_variants_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "email_templates_slug_key" ON "email_templates"("slug");

-- CreateIndex
CREATE INDEX "idx_template_status" ON "email_templates"("status");

-- CreateIndex
CREATE INDEX "idx_template_active" ON "email_templates"("isActive");

-- CreateIndex
CREATE INDEX "idx_template_category" ON "email_templates"("category");

-- CreateIndex
CREATE INDEX "idx_template_created" ON "email_templates"("createdAt");

-- CreateIndex
CREATE INDEX "idx_version_template" ON "email_template_versions"("templateId");

-- CreateIndex
CREATE INDEX "idx_version_status" ON "email_template_versions"("status");

-- CreateIndex
CREATE INDEX "idx_version_production_start" ON "email_template_versions"("productionStartAt");

-- CreateIndex
CREATE UNIQUE INDEX "email_template_versions_templateId_version_key" ON "email_template_versions"("templateId", "version");

-- CreateIndex
CREATE INDEX "idx_variant_template" ON "email_template_variants"("templateId");

-- CreateIndex
CREATE INDEX "idx_variant_status" ON "email_template_variants"("status");

-- CreateIndex
CREATE INDEX "idx_variant_traffic" ON "email_template_variants"("trafficPercentage");

-- CreateIndex
CREATE UNIQUE INDEX "email_template_variants_templateId_name_key" ON "email_template_variants"("templateId", "name");

-- CreateIndex
CREATE INDEX "idx_email_log_template" ON "email_logs"("templateId");

-- CreateIndex
CREATE INDEX "idx_email_log_variant" ON "email_logs"("variantId");

-- AddForeignKey
ALTER TABLE "email_logs" ADD CONSTRAINT "email_logs_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "email_templates"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "email_logs" ADD CONSTRAINT "email_logs_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "email_template_variants"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "email_templates" ADD CONSTRAINT "email_templates_currentVersionId_fkey" FOREIGN KEY ("currentVersionId") REFERENCES "email_template_versions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "email_template_versions" ADD CONSTRAINT "email_template_versions_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "email_templates"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "email_template_variants" ADD CONSTRAINT "email_template_variants_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "email_templates"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "email_template_variants" ADD CONSTRAINT "email_template_variants_versionId_fkey" FOREIGN KEY ("versionId") REFERENCES "email_template_versions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
