/*
  Warnings:

  - A unique constraint covering the columns `[userId]` on the table `email_verification_codes` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[userId]` on the table `password_reset_tokens` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[userId]` on the table `two_factor_codes` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "idx_email_verification_user";

-- DropIndex
DROP INDEX "idx_password_reset_user";

-- DropIndex
DROP INDEX "idx_2fa_code_user";

-- CreateIndex
CREATE UNIQUE INDEX "email_verification_codes_userId_key" ON "email_verification_codes"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "password_reset_tokens_userId_key" ON "password_reset_tokens"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "two_factor_codes_userId_key" ON "two_factor_codes"("userId");
