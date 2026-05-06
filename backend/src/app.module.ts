import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ScheduleModule } from '@nestjs/schedule';
import { PrismaModule } from './infra/database/prisma.module';
import { LotteryModule } from './modules/lottery/lottery.module';
import { DrawModule } from './modules/draw/draw.module';
import { StatsModule } from './modules/stats/stats.module';
import { GeneratorModule } from './modules/generator/generator.module';
import { WorkerModule } from './workers/worker.module';

@Module({
  imports: [
    BullModule.forRoot({
      connection: {
        url: process.env.REDIS_URL,
        tls: {}, // Required for Upstash
      },
    }),

    ScheduleModule.forRoot(),
    PrismaModule,
    LotteryModule,
    DrawModule,
    StatsModule,
    GeneratorModule,
    WorkerModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}


