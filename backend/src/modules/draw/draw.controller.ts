import { Controller, Get, Param, Post } from '@nestjs/common';
import { DrawService } from './draw.service';
import { LotteryService } from '../lottery/lottery.service';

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
  async syncAll() {
    const lotteries = await this.lotteryService.findAll();
    const results: any[] = [];
    for (const lot of lotteries) {
      try {
        const pull = await this.drawService.ingestLatest(lot.name);
        results.push({ name: lot.name, status: 'success', contest: pull.contestNumber });
      } catch (e) {
        results.push({ name: lot.name, status: 'error', message: e.message });
      }
    }
    return results;
  }

  @Post('ingest/:lottery')
  async ingest(@Param('lottery') lottery: string) {
    return this.drawService.ingestLatest(lottery);
  }
}
