-- DropIndex
DROP INDEX "bills_syncHash_key";

-- CreateIndex
CREATE INDEX "idx_bill_sync_hash" ON "bills"("syncHash");
