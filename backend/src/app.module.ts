import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ScheduleModule } from '@nestjs/schedule';
import { PrismaModule } from './infra/database/prisma.module';
import { LotteryModule } from './modules/lottery/lottery.module';
import { DrawModule } from './modules/draw/draw.module';
import { StatsModule } from './modules/stats/stats.module';
import { GeneratorModule } from './modules/generator/generator.module';
import { WorkerModule } from './workers/worker.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';

@Module({
  imports: [
    BullModule.forRoot({
      connection: {
        url: process.env.REDIS_URL,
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
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
