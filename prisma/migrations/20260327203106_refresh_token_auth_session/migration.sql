/*
  Warnings:

  - A unique constraint covering the columns `[refreshToken]` on the table `auth_sessions` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[assertionToken]` on the table `auth_sessions` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "auth_sessions" ADD COLUMN     "refreshToken" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "auth_sessions_refreshToken_key" ON "auth_sessions"("refreshToken");

-- CreateIndex
CREATE UNIQUE INDEX "auth_sessions_assertionToken_key" ON "auth_sessions"("assertionToken");
