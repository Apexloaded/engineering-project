/*
  Warnings:

  - A unique constraint covering the columns `[syncHash]` on the table `bills` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "bills" ADD COLUMN     "syncHash" CHAR(64);

-- CreateIndex
CREATE UNIQUE INDEX "bills_syncHash_key" ON "bills"("syncHash");
