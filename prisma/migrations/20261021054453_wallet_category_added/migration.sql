-- CreateEnum
CREATE TYPE "WalletCategory" AS ENUM ('FIAT', 'CRYPTO');

-- AlterTable
ALTER TABLE "user_wallets" ADD COLUMN     "category" "WalletCategory" NOT NULL DEFAULT 'FIAT';
