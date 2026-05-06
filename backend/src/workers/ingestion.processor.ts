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

  async process(job: Job<any, any, string>): Promise<any> {
    this.logger.log(`Processing ingestion job: ${job.name}`);
    
    const allLotteries = await this.lotteryService.findAll();

    for (const lot of allLotteries) {
      try {
        this.logger.log(`Ingesting data for ${lot.name}...`);
        await this.drawService.ingestLatest(lot.name);
        
        this.logger.log(`Updating stats for ${lot.name}...`);
        await this.statsService.updateStats(lot.name);
      } catch (error) {
        this.logger.error(`Error processing ${lot.name}: ${error.message}`);
      }
    }

    this.logger.log('Starting heavy Python analysis...');
    await this.statsService.runHeavyAnalysis();

    this.logger.log('Ingestion job completed');

  }
}
