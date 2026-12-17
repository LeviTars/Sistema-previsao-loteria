-- CreateTable
CREATE TABLE "lottery_info" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "totalNumbers" INTEGER NOT NULL,
    "drawCount" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "lottery_info_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lottery_draws" (
    "id" TEXT NOT NULL,
    "lotteryId" TEXT NOT NULL,
    "contestNumber" INTEGER NOT NULL,
    "drawDate" TIMESTAMP(3) NOT NULL,
    "numbers" INTEGER[],

    CONSTRAINT "lottery_draws_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lottery_number_stats" (
    "id" TEXT NOT NULL,
    "lotteryId" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "frequency" INTEGER NOT NULL DEFAULT 0,
    "delay" INTEGER NOT NULL DEFAULT 0,
    "lastDrawnAt" TIMESTAMP(3),
    "advancedData" JSONB,

    CONSTRAINT "lottery_number_stats_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lottery_generated_games" (
    "id" TEXT NOT NULL,
    "lotteryId" TEXT NOT NULL,
    "numbers" INTEGER[],
    "strategyUsed" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lottery_generated_games_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lottery_strategies" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "rules" JSONB NOT NULL,

    CONSTRAINT "lottery_strategies_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "lottery_info_name_key" ON "lottery_info"("name");

-- CreateIndex
CREATE UNIQUE INDEX "lottery_draws_lotteryId_contestNumber_key" ON "lottery_draws"("lotteryId", "contestNumber");

-- CreateIndex
CREATE UNIQUE INDEX "lottery_number_stats_lotteryId_number_key" ON "lottery_number_stats"("lotteryId", "number");

-- CreateIndex
CREATE UNIQUE INDEX "lottery_strategies_name_key" ON "lottery_strategies"("name");

-- AddForeignKey
ALTER TABLE "lottery_draws" ADD CONSTRAINT "lottery_draws_lotteryId_fkey" FOREIGN KEY ("lotteryId") REFERENCES "lottery_info"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lottery_number_stats" ADD CONSTRAINT "lottery_number_stats_lotteryId_fkey" FOREIGN KEY ("lotteryId") REFERENCES "lottery_info"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lottery_generated_games" ADD CONSTRAINT "lottery_generated_games_lotteryId_fkey" FOREIGN KEY ("lotteryId") REFERENCES "lottery_info"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
