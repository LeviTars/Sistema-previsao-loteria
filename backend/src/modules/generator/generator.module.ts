import {
  Module,
  Controller,
  Get,
  Post,
  Body,
  Query,
  Delete,
  UseGuards,
} from '@nestjs/common';
import { GeneratorService } from './generator.service';
import { LotteryModule } from '../lottery/lottery.module';
import { StatsModule } from '../stats/stats.module';
import { GenerateGameDto } from './dto/generate-game.dto';
import { HistoryQueryDto } from './dto/history-query.dto';
import { AdminApiKeyGuard } from '../../common/guards/admin-api-key.guard';

@Controller('generator')
export class GeneratorController {
  constructor(private readonly generatorService: GeneratorService) {}

  @Post('generate')
  async generate(@Body() body: GenerateGameDto) {
    return this.generatorService.generate(
      body.lottery,
      body.quantity,
      body.strategyId,
    );
  }

  @Get('history')
  async getHistory(@Query() query: HistoryQueryDto) {
    return this.generatorService.getHistory(query.startDate, query.endDate);
  }

  @Delete('history')
  @UseGuards(AdminApiKeyGuard)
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
