import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../infra/database/prisma.service';
import { CaixaClient } from '../../integrations/caixa.client';
import { LotteryService } from '../lottery/lottery.service';

@Injectable()
export class DrawService {
  private readonly logger = new Logger(DrawService.name);

  constructor(
    private prisma: PrismaService,
    private caixaClient: CaixaClient,
    private lotteryService: LotteryService,
  ) {}

  private sanitizeData(data: any): any {
    if (typeof data === 'string') {
      return data.replace(/\0/g, '');
    }
    if (Array.isArray(data)) {
      return data.map(v => this.sanitizeData(v));
    }
    if (data !== null && typeof data === 'object') {
      const sanitized = {};
      for (const key in data) {
        sanitized[key] = this.sanitizeData(data[key]);
      }
      return sanitized;
    }
    return data;
  }

  async ingestLatest(lotteryName: string) {
    const lottery = await this.lotteryService.findByName(lotteryName);
    if (!lottery) throw new Error(`Lottery ${lotteryName} not found`);

    const rawExternalData = await this.caixaClient.getLatestDraw(lotteryName);
    const externalData = this.sanitizeData(rawExternalData);
    
    // Safety check for lotteries that might not return a standard list of numbers (e.g. Federal, Loteca)
    let rawNumbers = externalData.listaDezenas || externalData.dezenasSorteadasOrdemSorteio || [];
    
    // Dupla Sena specific: combine first and second draw
    if (lotteryName.toLowerCase().replace(/[^a-z0-9]/g, '') === 'duplasena' && externalData.listaDezenasSegundoSorteio) {
      rawNumbers = [...(externalData.listaDezenas || []), ...(externalData.listaDezenasSegundoSorteio || [])];
    }

    const numbers = rawNumbers.map(n => parseInt(n, 10)).filter(n => !isNaN(n));

    // Parse date safely to avoid timezone shifts (09/04/2026 -> 2026-04-09 12:00:00 UTC)
    this.logger.log(`Raw dataApuracao from Caixa: ${externalData.dataApuracao}`);
    
    const [day, month, year] = externalData.dataApuracao.split('/').map(Number);
    const drawDate = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
    
    this.logger.log(`Parsed drawDate for DB: ${drawDate.toISOString()} (UTC Noon)`);

    const draw = await this.prisma.draw.upsert({
      where: {
        lotteryId_contestNumber: {
          lotteryId: lottery.id,
          contestNumber: externalData.numero,
        },
      },
      update: {
        drawDate, // Fix existing wrong dates
        numbers, // Update numbers (crucial for Dupla Sena fix)
        prizeValue: externalData.valorEstimadoProximoConcurso,
        isAccumulated: externalData.acumulado,
        details: externalData as any,
      },
      create: {
        lotteryId: lottery.id,
        contestNumber: externalData.numero,
        drawDate,
        numbers,
        prizeValue: externalData.valorEstimadoProximoConcurso,
        isAccumulated: externalData.acumulado,
        details: externalData as any,
      },
    });

    // Update lottery info
    await this.prisma.lottery.update({
      where: { id: lottery.id },
      data: { 
        drawCount: { increment: 1 },
        lastSyncAt: new Date(),
      },
    });

    return draw;
  }

  async findByLottery(lotteryName: string) {
    const lottery = await this.lotteryService.findByName(lotteryName);
    if (!lottery) return [];

    return this.prisma.draw.findMany({
      where: { lotteryId: lottery.id },
      orderBy: { contestNumber: 'desc' },
    });
  }
}
