import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Injectable()
export class IngestionScheduler {
  private readonly logger = new Logger(IngestionScheduler.name);

  constructor(@InjectQueue('ingestion') private ingestionQueue: Queue) {}

  // Run every 4 hours
  @Cron('0 0 */4 * * *')
  async handleDailyIngestion() {
    this.logger.log('Scheduling daily ingestion job...');
    await this.ingestionQueue.add('daily-sync', {});
  }

  // Also trigger once on startup for testing/initial population
  async onModuleInit() {
    this.logger.log('Triggering initial ingestion job on startup...');
    await this.ingestionQueue.add('initial-sync', {});
  }
}
