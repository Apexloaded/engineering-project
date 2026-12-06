/*
  Warnings:

  - You are about to drop the column `platformUserId` on the `user_platforms` table. All the data in the column will be lost.
  - You are about to drop the column `platformUsername` on the `user_platforms` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[externalUserId]` on the table `user_platforms` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `externalUserId` to the `user_platforms` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "user_platforms_platformUserId_key";

-- DropIndex
DROP INDEX "user_platforms_userId_platformUserId_idx";

-- AlterTable
ALTER TABLE "user_platforms" DROP COLUMN "platformUserId",
DROP COLUMN "platformUsername",
ADD COLUMN     "externalUserId" TEXT NOT NULL,
ADD COLUMN     "externalUsername" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "user_platforms_externalUserId_key" ON "user_platforms"("externalUserId");

-- CreateIndex
CREATE INDEX "user_platforms_userId_externalUserId_idx" ON "user_platforms"("userId", "externalUserId");
