/*
  Warnings:

  - Added the required column `channel` to the `virtual_bank_accounts` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "virtual_bank_accounts" ADD COLUMN     "channel" "Channel" NOT NULL;
