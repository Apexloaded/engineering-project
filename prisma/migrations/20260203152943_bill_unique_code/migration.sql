/*
  Warnings:

  - A unique constraint covering the columns `[code]` on the table `bills` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "bills_code_key" ON "bills"("code");
