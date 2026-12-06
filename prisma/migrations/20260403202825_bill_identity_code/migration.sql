/*
  Adds identityCode field to bills table.
  - identityCode stores the deterministic cross-provider variationCode (was previously in `code`)
  - code is reassigned to a clean sequential format: {billerCode}-01, -02, etc.
  - Composite unique moves from [billerId, code] to [billerId, identityCode]
*/

-- 1. Drop the old composite unique (billerId + code)
DROP INDEX "bills_billerId_code_key";

-- 2. Add identityCode as nullable first
ALTER TABLE "bills" ADD COLUMN "identityCode" TEXT;

-- 3. Backfill identityCode from existing code (which currently holds the variationCode)
UPDATE "bills" SET "identityCode" = "code";

-- 4. Reassign code to sequential values per biller, ordered by creation date
-- Uses the biller's own code as prefix: BC-DAT-GLO-NG-01, BC-DAT-GLO-NG-02, ...
UPDATE "bills" b
SET "code" = sub."newCode"
FROM (
  SELECT
    bill.id,
    biller.code || '-' || LPAD(ROW_NUMBER() OVER (
      PARTITION BY bill."billerId"
      ORDER BY bill."createdAt" ASC
    )::TEXT, 2, '0') AS "newCode"
  FROM "bills" bill
  JOIN "billers" biller ON biller.id = bill."billerId"
) sub
WHERE b.id = sub.id;

-- 5. Make identityCode NOT NULL now that all rows are backfilled
ALTER TABLE "bills" ALTER COLUMN "identityCode" SET NOT NULL;

-- 6. Create the new composite unique on [billerId, identityCode]
CREATE UNIQUE INDEX "bills_billerId_identityCode_key" ON "bills"("billerId", "identityCode");
