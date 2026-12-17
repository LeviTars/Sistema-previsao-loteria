import { Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { DrawService } from './draw.service';
import { LotteryService } from '../lottery/lottery.service';
import { AdminApiKeyGuard } from '../../common/guards/admin-api-key.guard';
import { BackfillDrawsDto } from './dto/backfill-draws.dto';

@Controller('draws')
export class DrawController {
  constructor(
    private readonly drawService: DrawService,
    private readonly lotteryService: LotteryService,
  ) {}

  @Get(':lottery')
  async getDraws(@Param('lottery') lottery: string) {
    return this.drawService.findByLottery(lottery);
  }

  @Post('sync-all')
  @UseGuards(AdminApiKeyGuard)
  async syncAll() {
    const lotteries = await this.lotteryService.findAll();
    const results: Array<Record<string, unknown>> = [];
    for (const lot of lotteries) {
      try {
        const pull = await this.drawService.ingestLatest(lot.name);
        results.push({
          name: lot.name,
          status: 'success',
          contest: pull.contestNumber,
        });
      } catch (error) {
        results.push({
          name: lot.name,
          status: 'error',
          message: error instanceof Error ? error.message : 'Erro desconhecido',
        });
      }
    }
    return results;
  }

  @Post('ingest/:lottery')
  @UseGuards(AdminApiKeyGuard)
  async ingest(@Param('lottery') lottery: string) {
    return this.drawService.ingestLatest(lottery);
  }

  @Post('backfill/:lottery')
  @UseGuards(AdminApiKeyGuard)
  async backfill(
    @Param('lottery') lottery: string,
    @Query() query: BackfillDrawsDto,
  ) {
    return this.drawService.backfillHistory(lottery, query.limit);
  }
}
