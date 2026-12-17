-- AlterTable
ALTER TABLE "lottery_info"
ADD COLUMN "config" JSONB,
ADD COLUMN "maxNumbers" INTEGER NOT NULL DEFAULT 100,
ADD COLUMN "minNumbers" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN "lastSyncAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "lottery_draws"
ADD COLUMN "isAccumulated" BOOLEAN DEFAULT false,
ADD COLUMN "prizeValue" DOUBLE PRECISION,
ADD COLUMN "details" JSONB;

-- AlterTable
ALTER TABLE "lottery_generated_games"
ADD COLUMN "specialItems" JSONB;
