-- AlterTable
ALTER TABLE "users" ADD COLUMN     "password" CHAR(60),
ADD COLUMN     "passwordChangedAt" TIMESTAMP(3),
ADD COLUMN     "refreshTokenHash" TEXT;
