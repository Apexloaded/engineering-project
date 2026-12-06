-- CreateEnum
CREATE TYPE "EmailStatus" AS ENUM ('PENDING', 'PROCESSING', 'SENT', 'DELIVERED', 'FAILED', 'BOUNCED', 'OPEN', 'CLICK', 'UNSUBSCRIBED');

-- CreateEnum
CREATE TYPE "EmailTemplate" AS ENUM ('EMAIL_VERIFICATION', 'PASSWORD_RESET', 'PASSWORD_CHANGED', 'LOGIN_ALERT', 'WALLET_DEPOSIT_SUCCESS', 'WALLET_WITHDRAWAL_SUCCESS', 'WALLET_TRANSFER_SUCCESS', 'WALLET_TRANSFER_RECEIVED', 'BILL_REMINDER', 'BILL_PAYMENT_RECEIPT', 'BILL_OVERDUE', 'BILL_SHARED', 'BILL_REQUEST_RECEIVED', 'GROUP_BILL_INVITATION', 'GROUP_BILL_CONTRIBUTION', 'GROUP_BILL_COMPLETED', 'LOAN_REQUEST_RECEIVED', 'LOAN_APPROVED', 'LOAN_DISBURSED', 'LOAN_REPAYMENT_DUE', 'ACCOUNT_LOCKED', 'SUSPICIOUS_ACTIVITY', 'SECURITY_CODE', 'ACCOUNT_CREATED', 'ACCOUNT_UPDATED', 'ACCOUNT_CLOSED', 'NEWSLETTER', 'PROMOTIONAL', 'CONTACT_US_RECEIVED', 'CONTACT_US_RESPONSE', 'FEEDBACK_RECEIVED');

-- CreateTable
CREATE TABLE "email_logs" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "recipientEmail" VARCHAR(255) NOT NULL,
    "subject" VARCHAR(500) NOT NULL,
    "template" "EmailTemplate" NOT NULL,
    "contentHash" TEXT,
    "templateData" JSONB,
    "status" "EmailStatus" NOT NULL DEFAULT 'PENDING',
    "deliveryProvider" TEXT DEFAULT 'mailgun',
    "providerMessageId" TEXT,
    "attemptCount" INTEGER NOT NULL DEFAULT 0,
    "maxRetries" INTEGER NOT NULL DEFAULT 3,
    "nextRetryAt" TIMESTAMP(3),
    "sentAt" TIMESTAMP(3),
    "deliveredAt" TIMESTAMP(3),
    "bouncedAt" TIMESTAMP(3),
    "failedAt" TIMESTAMP(3),
    "openedAt" TIMESTAMP(3),
    "clickedAt" TIMESTAMP(3),
    "failureReason" TEXT,
    "failureCode" VARCHAR(50),
    "providerResponse" JSONB,
    "notificationId" TEXT,
    "purpose" VARCHAR(255),
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "email_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "email_logs_providerMessageId_key" ON "email_logs"("providerMessageId");

-- CreateIndex
CREATE INDEX "idx_email_log_user" ON "email_logs"("userId");

-- CreateIndex
CREATE INDEX "idx_email_log_recipient" ON "email_logs"("recipientEmail");

-- CreateIndex
CREATE INDEX "idx_email_log_status" ON "email_logs"("status");

-- CreateIndex
CREATE INDEX "idx_email_log_template" ON "email_logs"("template");

-- CreateIndex
CREATE INDEX "idx_email_log_created" ON "email_logs"("createdAt");

-- CreateIndex
CREATE INDEX "idx_email_log_sent" ON "email_logs"("sentAt");

-- CreateIndex
CREATE INDEX "idx_email_log_purpose" ON "email_logs"("purpose");

-- AddForeignKey
ALTER TABLE "email_logs" ADD CONSTRAINT "email_logs_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
