/*
  Warnings:

  - Added the required column `billReference` to the `bill_payments` table without a default value. This is not possible if the table is not empty.
  - Added the required column `billReference` to the `user_bills` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "bill_payments" ADD COLUMN     "billReference" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "user_bills" ADD COLUMN     "billReference" TEXT NOT NULL;
