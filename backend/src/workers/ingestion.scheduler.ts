import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Injectable()
export class IngestionScheduler {
  private readonly logger = new Logger(IngestionScheduler.name);
  private readonly fourHoursInMs = 4 * 60 * 60 * 1000;

  constructor(@InjectQueue('ingestion') private ingestionQueue: Queue) {}

  // Run every 4 hours
  @Cron('0 0 */4 * * *')
  async handleDailyIngestion() {
    this.logger.log('Scheduling daily ingestion job...');
    const timeBucket = Math.floor(Date.now() / this.fourHoursInMs);
    await this.ingestionQueue.add(
      'daily-sync',
      {},
      {
        jobId: `daily-sync-${timeBucket}`,
        removeOnComplete: { count: 50 },
        removeOnFail: { count: 50 },
      },
    );
  }

  // Also trigger once on startup for testing/initial population
  async onModuleInit() {
    this.logger.log('Triggering initial ingestion job on startup...');
    const dateBucket = new Date().toISOString().slice(0, 10);
    await this.ingestionQueue.add(
      'initial-sync',
      {},
      {
        // Nest watch restarts must not enqueue the same expensive pipeline again.
        jobId: `initial-sync-${dateBucket}`,
        removeOnComplete: { count: 50 },
        removeOnFail: { count: 50 },
      },
    );
  }
}
