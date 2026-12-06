/*
  Warnings:

  - Made the column `syncHash` on table `bills` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "bills" ALTER COLUMN "syncHash" SET NOT NULL;
