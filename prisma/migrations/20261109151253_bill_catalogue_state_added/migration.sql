-- CreateTable
CREATE TABLE "bill_catalogue_state" (
    "id" TEXT NOT NULL DEFAULT 'global',
    "version" INTEGER NOT NULL DEFAULT 1,
    "lastChangedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "bill_catalogue_state_pkey" PRIMARY KEY ("id")
);
