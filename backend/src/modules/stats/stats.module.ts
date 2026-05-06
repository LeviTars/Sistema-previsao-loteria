import { Module, Controller, Get, Param, Post } from '@nestjs/common';
import { StatsService } from './stats.service';
import { LotteryModule } from '../lottery/lottery.module';


@Controller('stats')
export class StatsController {
  constructor(private readonly statsService: StatsService) {}

  @Get(':lottery')
  async getStats(@Param('lottery') lottery: string) {
    return this.statsService.getStats(lottery);
  }

  @Get(':lottery/ai-picks')
  async getAIPicks(@Param('lottery') lottery: string) {
    return this.statsService.getAIPicks(lottery);
  }

  @Post('update/:lottery')
  async update(@Param('lottery') lottery: string) {
    return this.statsService.updateStats(lottery);
  }
}

@Module({
  imports: [LotteryModule],
  controllers: [StatsController],
  providers: [StatsService],
  exports: [StatsService],
})
export class StatsModule {}
