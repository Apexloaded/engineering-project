/*
  Warnings:

  - Added the required column `syncHash` to the `billers` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "billers" ADD COLUMN     "syncHash" CHAR(64) NOT NULL;
