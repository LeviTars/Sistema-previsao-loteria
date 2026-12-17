import {
  BadGatewayException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../infra/database/prisma.service';
import { CaixaClient, CaixaResponse } from '../../integrations/caixa.client';
import { LotteryService } from '../lottery/lottery.service';

@Injectable()
export class DrawService {
  private readonly logger = new Logger(DrawService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly caixaClient: CaixaClient,
    private readonly lotteryService: LotteryService,
  ) {}

  private sanitizeData(data: unknown): unknown {
    if (typeof data === 'string') return data.replace(/\0/g, '');
    if (Array.isArray(data))
      return data.map((value) => this.sanitizeData(value));
    if (data !== null && typeof data === 'object') {
      return Object.fromEntries(
        Object.entries(data).map(([key, value]) => [
          key,
          this.sanitizeData(value),
        ]),
      );
    }
    return data;
  }

  private parseDrawDate(value: string): Date {
    const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
    if (!match)
      throw new BadGatewayException(
        `Data invalida recebida da CAIXA: ${value}`,
      );

    const [, day, month, year] = match.map(Number);
    const date = new Date(Date.UTC(year, month - 1, day, 12));
    if (
      date.getUTCFullYear() !== year ||
      date.getUTCMonth() !== month - 1 ||
      date.getUTCDate() !== day
    ) {
      throw new BadGatewayException(
        `Data inexistente recebida da CAIXA: ${value}`,
      );
    }
    return date;
  }

  private extractNumbers(lotteryName: string, data: CaixaResponse): number[] {
    let rawNumbers =
      data.listaDezenas ?? data.dezenasSorteadasOrdemSorteio ?? [];
    if (lotteryName === 'duplasena' && data.listaDezenasSegundoSorteio) {
      rawNumbers = [...rawNumbers, ...data.listaDezenasSegundoSorteio];
    }

    return rawNumbers
      .map((number) => Number.parseInt(number, 10))
      .filter((number) => Number.isInteger(number));
  }

  private async saveDraw(
    lotteryId: string,
    lotteryName: string,
    response: CaixaResponse,
  ) {
    const sanitized = this.sanitizeData(response) as Prisma.InputJsonObject;
    const drawDate = this.parseDrawDate(response.dataApuracao);
    const numbers = this.extractNumbers(lotteryName, response);

    if (!Number.isInteger(response.numero) || response.numero < 1) {
      throw new BadGatewayException(
        'Numero de concurso invalido recebido da CAIXA',
      );
    }

    return this.prisma.draw.upsert({
      where: {
        lotteryId_contestNumber: {
          lotteryId,
          contestNumber: response.numero,
        },
      },
      update: {
        drawDate,
        numbers,
        prizeValue: response.valorEstimadoProximoConcurso,
        isAccumulated: response.acumulado,
        details: sanitized,
      },
      create: {
        lotteryId,
        contestNumber: response.numero,
        drawDate,
        numbers,
        prizeValue: response.valorEstimadoProximoConcurso,
        isAccumulated: response.acumulado,
        details: sanitized,
      },
    });
  }

  private async refreshLotteryMetadata(lotteryId: string): Promise<void> {
    const drawCount = await this.prisma.draw.count({ where: { lotteryId } });
    await this.prisma.lottery.update({
      where: { id: lotteryId },
      data: { drawCount, lastSyncAt: new Date() },
    });
  }

  async ingestLatest(lotteryName: string) {
    const normalizedName = lotteryName.toLowerCase();
    const lottery = await this.lotteryService.findByName(normalizedName);
    if (!lottery)
      throw new NotFoundException(`Loteria ${lotteryName} nao encontrada`);

    const response = await this.caixaClient.getLatestDraw(normalizedName);
    const draw = await this.saveDraw(lottery.id, normalizedName, response);
    await this.refreshLotteryMetadata(lottery.id);
    return draw;
  }

  async backfillHistory(lotteryName: string, limit = 100) {
    const normalizedName = lotteryName.toLowerCase();
    const lottery = await this.lotteryService.findByName(normalizedName);
    if (!lottery)
      throw new NotFoundException(`Loteria ${lotteryName} nao encontrada`);

    const latest = await this.caixaClient.getLatestDraw(normalizedName);
    const existing = await this.prisma.draw.findMany({
      where: { lotteryId: lottery.id },
      select: { contestNumber: true },
    });
    const existingNumbers = new Set(existing.map((draw) => draw.contestNumber));
    const missing: number[] = [];

    for (
      let contest = latest.numero;
      contest >= 1 && missing.length < limit;
      contest -= 1
    ) {
      if (!existingNumbers.has(contest)) missing.push(contest);
    }

    const errors: Array<{ contest: number; message: string }> = [];
    let imported = 0;
    const concurrency = 5;

    for (let index = 0; index < missing.length; index += concurrency) {
      const batch = missing.slice(index, index + concurrency);
      const results = await Promise.allSettled(
        batch.map(async (contest) => {
          const response =
            contest === latest.numero
              ? latest
              : await this.caixaClient.getDrawByNumber(normalizedName, contest);
          return this.saveDraw(lottery.id, normalizedName, response);
        }),
      );
      results.forEach((result, resultIndex) => {
        if (result.status === 'fulfilled') imported += 1;
        else {
          const reason: unknown = result.reason;
          errors.push({
            contest: batch[resultIndex],
            message:
              reason instanceof Error ? reason.message : 'Erro desconhecido',
          });
        }
      });
    }

    await this.refreshLotteryMetadata(lottery.id);
    return { lottery: normalizedName, requested: limit, imported, errors };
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
