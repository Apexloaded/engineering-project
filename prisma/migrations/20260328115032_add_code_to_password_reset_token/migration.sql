/*
  Warnings:

  - Added the required column `codeHash` to the `password_reset_tokens` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "password_reset_tokens" ADD COLUMN     "codeAttempts" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "codeHash" VARCHAR(255) NOT NULL,
ADD COLUMN     "maxCodeRetries" INTEGER NOT NULL DEFAULT 5;
