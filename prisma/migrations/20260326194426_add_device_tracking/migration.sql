-- AlterTable
ALTER TABLE "users" ADD COLUMN     "lastActivityAt" TIMESTAMP(3),
ADD COLUMN     "lastActivityDeviceFingerprint" TEXT,
ADD COLUMN     "lastActivityDeviceName" TEXT,
ADD COLUMN     "lastLoginAt" TIMESTAMP(3),
ADD COLUMN     "lastLoginDeviceFingerprint" TEXT,
ADD COLUMN     "lastLoginDeviceName" TEXT,
ADD COLUMN     "lastLoginDeviceType" TEXT,
ADD COLUMN     "lastLoginIpAddress" TEXT;
