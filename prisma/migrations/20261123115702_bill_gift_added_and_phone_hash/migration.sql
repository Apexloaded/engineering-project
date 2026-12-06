/*
  Warnings:

  - You are about to drop the `bill_shares` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[inviteToken]` on the table `bill_requests` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[phoneHash]` on the table `users` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `amount` to the `bill_requests` table without a default value. This is not possible if the table is not empty.
  - Added the required column `currencyCode` to the `bill_requests` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "GiftStatus" AS ENUM ('PENDING', 'CLAIMED', 'DECLINED', 'EXPIRED', 'CANCELLED');

-- DropForeignKey
ALTER TABLE "bill_requests" DROP CONSTRAINT "bill_requests_recipientId_fkey";

-- DropForeignKey
ALTER TABLE "bill_shares" DROP CONSTRAINT "bill_shares_recipientId_fkey";

-- DropForeignKey
ALTER TABLE "bill_shares" DROP CONSTRAINT "bill_shares_sharerId_fkey";

-- DropForeignKey
ALTER TABLE "bill_shares" DROP CONSTRAINT "bill_shares_userBillId_fkey";

-- DropIndex
DROP INDEX "idx_request_recipient";

-- DropIndex
DROP INDEX "idx_request_status";

-- AlterTable
ALTER TABLE "bill_requests" ADD COLUMN     "amount" DECIMAL(18,2) NOT NULL,
ADD COLUMN     "currencyCode" TEXT NOT NULL,
ADD COLUMN     "expiresAt" TIMESTAMP(3),
ADD COLUMN     "inviteToken" TEXT,
ADD COLUMN     "notifiedAt" TIMESTAMP(3),
ADD COLUMN     "paidAt" TIMESTAMP(3),
ADD COLUMN     "recipientPhone" TEXT,
ALTER COLUMN "recipientId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "user_bills" ADD COLUMN     "billId" TEXT;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "phoneHash" TEXT;

-- DropTable
DROP TABLE "bill_shares";

-- DropEnum
DROP TYPE "ShareStatus";

-- CreateTable
CREATE TABLE "bill_gifts" (
    "id" TEXT NOT NULL,
    "userBillId" TEXT NOT NULL,
    "senderId" TEXT NOT NULL,
    "recipientId" TEXT NOT NULL,
    "message" TEXT,
    "amount" DECIMAL(18,2) NOT NULL,
    "currencyCode" TEXT NOT NULL,
    "status" "GiftStatus" NOT NULL DEFAULT 'PENDING',
    "billPaymentId" TEXT,
    "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "viewedAt" TIMESTAMP(3),
    "respondedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "refundedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "bill_gifts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "bill_gifts_billPaymentId_key" ON "bill_gifts"("billPaymentId");

-- CreateIndex
CREATE INDEX "idx_gift_bill" ON "bill_gifts"("userBillId");

-- CreateIndex
CREATE INDEX "idx_gift_sender_status" ON "bill_gifts"("senderId", "status");

-- CreateIndex
CREATE INDEX "idx_gift_recipient_status" ON "bill_gifts"("recipientId", "status");

-- CreateIndex
CREATE INDEX "idx_gift_status_expiry" ON "bill_gifts"("status", "expiresAt");

-- CreateIndex
CREATE INDEX "idx_gift_sent" ON "bill_gifts"("sentAt");

-- CreateIndex
CREATE UNIQUE INDEX "bill_requests_inviteToken_key" ON "bill_requests"("inviteToken");

-- CreateIndex
CREATE INDEX "idx_request_requester_time" ON "bill_requests"("requesterId", "requestedAt");

-- CreateIndex
CREATE INDEX "idx_request_recipient_status" ON "bill_requests"("recipientId", "status");

-- CreateIndex
CREATE INDEX "idx_request_phone_status" ON "bill_requests"("recipientPhone", "status");

-- CreateIndex
CREATE INDEX "idx_request_status_expiry" ON "bill_requests"("status", "expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "users_phoneHash_key" ON "users"("phoneHash");

-- AddForeignKey
ALTER TABLE "bill_gifts" ADD CONSTRAINT "bill_gifts_currencyCode_fkey" FOREIGN KEY ("currencyCode") REFERENCES "currencies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bill_gifts" ADD CONSTRAINT "bill_gifts_billPaymentId_fkey" FOREIGN KEY ("billPaymentId") REFERENCES "bill_payments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bill_gifts" ADD CONSTRAINT "bill_gifts_userBillId_fkey" FOREIGN KEY ("userBillId") REFERENCES "user_bills"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bill_gifts" ADD CONSTRAINT "bill_gifts_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bill_gifts" ADD CONSTRAINT "bill_gifts_recipientId_fkey" FOREIGN KEY ("recipientId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bill_requests" ADD CONSTRAINT "bill_requests_currencyCode_fkey" FOREIGN KEY ("currencyCode") REFERENCES "currencies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bill_requests" ADD CONSTRAINT "bill_requests_recipientId_fkey" FOREIGN KEY ("recipientId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
