import { Module, Controller, Get, Post, Body, Query, Delete } from '@nestjs/common';
import { GeneratorService } from './generator.service';
import { LotteryModule } from '../lottery/lottery.module';
import { StatsModule } from '../stats/stats.module';


@Controller('generator')
export class GeneratorController {
  constructor(private readonly generatorService: GeneratorService) {}

  @Post('generate')
  async generate(@Body() body: { lottery: string, quantity?: number, strategyId?: string }) {
    return this.generatorService.generate(body.lottery, body.quantity, body.strategyId);
  }

  @Get('history')
  async getHistory(@Query('startDate') startDate?: string, @Query('endDate') endDate?: string) {
    return this.generatorService.getHistory(startDate, endDate);
  }

  @Delete('history')
  async clearHistory() {
    return this.generatorService.clearHistory();
  }
}

@Module({
  imports: [LotteryModule, StatsModule],
  controllers: [GeneratorController],
  providers: [GeneratorService],
  exports: [GeneratorService],
})
export class GeneratorModule {}
