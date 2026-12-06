/*
  Warnings:

  - A unique constraint covering the columns `[tag]` on the table `users` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "users" ADD COLUMN     "tag" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "users_tag_key" ON "users"("tag");

-- CreateIndex
CREATE INDEX "idx_user_tag" ON "users"("tag");
