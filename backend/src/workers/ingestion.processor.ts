import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';
import { DrawService } from '../modules/draw/draw.service';
import { StatsService } from '../modules/stats/stats.service';
import { LotteryService } from '../modules/lottery/lottery.service';

@Processor('ingestion')
export class IngestionProcessor extends WorkerHost {
  private readonly logger = new Logger(IngestionProcessor.name);

  constructor(
    private drawService: DrawService,
    private statsService: StatsService,
    private lotteryService: LotteryService,
  ) {
    super();
  }

  async process(job: Job<unknown, void, string>): Promise<void> {
    this.logger.log(`Processing ingestion job: ${job.name}`);

    const allLotteries = await this.lotteryService.findAll();
    const configuredBatchSize = Number.parseInt(
      process.env.HISTORY_SYNC_BATCH_SIZE ?? '20',
      10,
    );
    const historyBatchSize = Number.isInteger(configuredBatchSize)
      ? Math.min(Math.max(configuredBatchSize, 1), 100)
      : 20;

    for (const lot of allLotteries) {
      try {
        this.logger.log(
          `Synchronizing up to ${historyBatchSize} draws for ${lot.name}...`,
        );
        await this.drawService.backfillHistory(lot.name, historyBatchSize);

        this.logger.log(`Updating stats for ${lot.name}...`);
        await this.statsService.updateStats(lot.name);
      } catch (error: unknown) {
        const message =
          error instanceof Error ? error.message : 'Unknown error';
        this.logger.error(`Error processing ${lot.name}: ${message}`);
      }
    }

    this.logger.log('Starting heavy Python analysis...');
    await this.statsService.runHeavyAnalysis();

    this.logger.log('Ingestion job completed');
  }
}
