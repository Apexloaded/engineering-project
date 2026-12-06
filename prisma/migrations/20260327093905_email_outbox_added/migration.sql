-- CreateEnum
CREATE TYPE "OutboxStatus" AS ENUM ('PENDING', 'PUBLISHED', 'PROCESSING', 'PROCESSED', 'FAILED');

-- CreateTable
CREATE TABLE "email_outbox" (
    "id" TEXT NOT NULL,
    "eventType" VARCHAR(50) NOT NULL,
    "status" "OutboxStatus" NOT NULL DEFAULT 'PENDING',
    "emailId" TEXT,
    "retryCount" INTEGER NOT NULL DEFAULT 0,
    "maxRetries" INTEGER NOT NULL DEFAULT 5,
    "lastError" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "publishedAt" TIMESTAMP(3),
    "processedAt" TIMESTAMP(3),
    "nextResyncAt" TIMESTAMP(3),
    "userId" TEXT,

    CONSTRAINT "email_outbox_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "outbox_logs" (
    "id" TEXT NOT NULL,
    "outboxId" TEXT NOT NULL,
    "eventType" VARCHAR(50) NOT NULL,
    "action" VARCHAR(50) NOT NULL,
    "success" BOOLEAN NOT NULL,
    "message" TEXT,
    "retryAttempt" INTEGER NOT NULL,
    "nextRetryAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "emailOutboxId" TEXT,

    CONSTRAINT "outbox_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_outbox_status" ON "email_outbox"("status");

-- CreateIndex
CREATE INDEX "idx_outbox_created" ON "email_outbox"("createdAt");

-- CreateIndex
CREATE INDEX "idx_outbox_published" ON "email_outbox"("publishedAt");

-- CreateIndex
CREATE INDEX "idx_outbox_processed" ON "email_outbox"("processedAt");

-- CreateIndex
CREATE INDEX "idx_outbox_email_id" ON "email_outbox"("emailId");

-- CreateIndex
CREATE INDEX "idx_outbox_resync" ON "email_outbox"("nextResyncAt");

-- CreateIndex
CREATE INDEX "idx_outbox_log_outbox" ON "outbox_logs"("outboxId");

-- CreateIndex
CREATE INDEX "idx_outbox_log_action" ON "outbox_logs"("action");

-- CreateIndex
CREATE INDEX "idx_outbox_log_created" ON "outbox_logs"("createdAt");

-- AddForeignKey
ALTER TABLE "outbox_logs" ADD CONSTRAINT "outbox_logs_outboxId_fkey" FOREIGN KEY ("outboxId") REFERENCES "email_outbox"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "outbox_logs" ADD CONSTRAINT "outbox_logs_emailOutboxId_fkey" FOREIGN KEY ("emailOutboxId") REFERENCES "email_outbox"("id") ON DELETE SET NULL ON UPDATE CASCADE;
