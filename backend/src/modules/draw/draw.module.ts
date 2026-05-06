import { Module } from '@nestjs/common';
import { DrawService } from './draw.service';
import { DrawController } from './draw.controller';
import { CaixaClient } from '../../integrations/caixa.client';
import { LotteryModule } from '../lottery/lottery.module';

@Module({
  imports: [LotteryModule],
  controllers: [DrawController],
  providers: [DrawService, CaixaClient],
  exports: [DrawService],
})
export class DrawModule {}
