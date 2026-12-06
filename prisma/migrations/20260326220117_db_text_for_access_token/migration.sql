/*
  Warnings:

  - A unique constraint covering the columns `[userId,deviceFingerprint,isActive]` on the table `user_sessions` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "user_sessions_userId_deviceFingerprint_isActive_key" ON "user_sessions"("userId", "deviceFingerprint", "isActive");
