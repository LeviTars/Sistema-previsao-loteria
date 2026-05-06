import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { DrawModule } from '../modules/draw/draw.module';
import { StatsModule } from '../modules/stats/stats.module';
import { LotteryModule } from '../modules/lottery/lottery.module';
import { IngestionProcessor } from './ingestion.processor';
import { IngestionScheduler } from './ingestion.scheduler';

@Module({
  imports: [
    BullModule.registerQueue({
      name: 'ingestion',
    }),
    DrawModule,
    StatsModule,
    LotteryModule,
  ],
  providers: [IngestionProcessor, IngestionScheduler],
  exports: [BullModule],
})
export class WorkerModule {}

