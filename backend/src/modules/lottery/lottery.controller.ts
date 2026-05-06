import { Controller, Get } from '@nestjs/common';
import { LotteryService } from './lottery.service';

@Controller('lotteries')
export class LotteryController {
  constructor(private readonly lotteryService: LotteryService) {}

  @Get()
  async findAll() {
    return this.lotteryService.findAll();
  }
}
