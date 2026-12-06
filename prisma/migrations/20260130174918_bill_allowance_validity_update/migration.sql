-- AlterTable
ALTER TABLE "bills" ADD COLUMN     "dataAllowanceUnit" TEXT,
ADD COLUMN     "dataAllowanceValue" DECIMAL(65,30),
ADD COLUMN     "smsAllowance" INTEGER,
ADD COLUMN     "validityUnit" TEXT,
ADD COLUMN     "validityValue" INTEGER,
ADD COLUMN     "voiceMinutes" INTEGER;
