/*
  Warnings:

  - A unique constraint covering the columns `[source,externalId]` on the table `webhook_logs` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `externalId` to the `webhook_logs` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "webhook_logs" ADD COLUMN     "externalId" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "webhook_logs_source_externalId_key" ON "webhook_logs"("source", "externalId");
