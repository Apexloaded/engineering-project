/*
  Warnings:

  - You are about to drop the column `isFixed` on the `bills` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "bills" DROP COLUMN "isFixed",
ADD COLUMN     "isFixedAmount" BOOLEAN NOT NULL DEFAULT true;
