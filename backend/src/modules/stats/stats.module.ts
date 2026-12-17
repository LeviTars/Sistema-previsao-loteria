import {
  Module,
  Controller,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { StatsService } from './stats.service';
import { LotteryModule } from '../lottery/lottery.module';
import { AdminApiKeyGuard } from '../../common/guards/admin-api-key.guard';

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
  @UseGuards(AdminApiKeyGuard)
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
