import { Injectable, Logger } from '@nestjs/common';
import type { NumberStats, Prisma } from '@prisma/client';
import { PrismaService } from '../../infra/database/prisma.service';
import { LotteryService } from '../lottery/lottery.service';
import { execFile } from 'child_process';
import { join } from 'path';

@Injectable()
export class StatsService {
  private readonly logger = new Logger(StatsService.name);

  constructor(
    private prisma: PrismaService,
    private lotteryService: LotteryService,
  ) {}

  async updateStats(lotteryName: string) {
    const lottery = await this.lotteryService.findByName(lotteryName);
    if (!lottery) return;
    const config = lottery.config as {
      predictive?: boolean;
      numberMin?: number;
      numberMax?: number;
    } | null;

    if (config?.predictive === false) {
      await this.prisma.numberStats.deleteMany({
        where: { lotteryId: lottery.id },
      });
      this.logger.log(
        `Skipped unsupported predictive stats for ${lotteryName}`,
      );
      return;
    }

    const allDraws = await this.prisma.draw.findMany({
      where: { lotteryId: lottery.id },
      orderBy: { contestNumber: 'desc' },
      select: {
        contestNumber: true,
        drawDate: true,
        numbers: true,
      },
    });

    if (allDraws.length === 0) return;

    // Reset stats or calculate from fresh
    const frequencyMap = new Map<number, number>();
    const lastDrawnMap = new Map<number, Date>();
    const lastContestMap = new Map<number, number>();

    allDraws.forEach((draw) => {
      draw.numbers.forEach((num) => {
        frequencyMap.set(num, (frequencyMap.get(num) || 0) + 1);
        if (!lastDrawnMap.has(num)) {
          lastDrawnMap.set(num, draw.drawDate);
          lastContestMap.set(num, draw.contestNumber);
        }
      });
    });

    const latestContest = allDraws[0].contestNumber;
    const updates: Prisma.PrismaPromise<NumberStats>[] = [];

    const numberMin = config?.numberMin ?? 1;
    const numberMax = config?.numberMax ?? lottery.totalNumbers;

    for (let i = numberMin; i <= numberMax; i++) {
      const frequency = frequencyMap.get(i) || 0;
      const lastDate = lastDrawnMap.get(i) || null;
      const lastContest = lastContestMap.get(i);
      const delay =
        lastContest === undefined ? latestContest : latestContest - lastContest;

      updates.push(
        this.prisma.numberStats.upsert({
          where: {
            lotteryId_number: {
              lotteryId: lottery.id,
              number: i,
            },
          },
          update: {
            frequency,
            delay,
            lastDrawnAt: lastDate,
          },
          create: {
            lotteryId: lottery.id,
            number: i,
            frequency,
            delay,
            lastDrawnAt: lastDate,
          },
        }),
      );
    }

    // A batch transaction uses a single checked-out connection instead of
    // repeatedly competing with HTTP requests for the small Prisma pool.
    await this.prisma.$transaction(updates);

    this.logger.log(`Updated stats for ${lotteryName}`);
  }

  async runHeavyAnalysis() {
    return new Promise((resolve, reject) => {
      const orchPath = join(process.cwd(), 'analysis/pipeline_orchestrator.py');
      const pythonExecutable = process.env.PYTHON_EXECUTABLE || 'py';

      this.logger.log(`Starting analytical pipeline: Orchestrated Execution`);

      execFile(pythonExecutable, [orchPath], (error, stdout, stderr) => {
        if (error) {
          this.logger.error(`Pipeline execution error: ${error.message}`);
          return reject(new Error(error.message, { cause: error }));
        }
        if (stderr) {
          this.logger.warn(`Pipeline stderr: ${stderr}`);
        }
        this.logger.log(`Pipeline completed successfully.`);
        resolve(stdout);
      });
    });
  }

  async getStats(lotteryName: string) {
    const lottery = await this.lotteryService.findByName(lotteryName);
    if (!lottery) return [];

    return this.prisma.numberStats.findMany({
      where: { lotteryId: lottery.id },
      orderBy: [{ frequency: 'desc' }, { number: 'asc' }],
    });
  }

  async getAIPicks(lotteryName: string) {
    const lottery = await this.lotteryService.findByName(lotteryName);
    if (!lottery) return [];

    const stats = await this.prisma.numberStats.findMany({
      where: { lotteryId: lottery.id },
    });

    // Sort by aiScore descending (aiScore is inside advancedData JSON)
    return stats
      .filter(
        (stat) =>
          this.isValidatedModel(stat.advancedData) &&
          this.getAiScore(stat.advancedData) !== undefined,
      )
      .sort((a, b) => {
        const scoreA = this.getAiScore(a.advancedData) ?? 0;
        const scoreB = this.getAiScore(b.advancedData) ?? 0;
        return scoreB - scoreA;
      })
      .slice(0, 15); // Return top 15 suggestions
  }

  private getAiScore(advancedData: Prisma.JsonValue): number | undefined {
    if (
      advancedData === null ||
      typeof advancedData !== 'object' ||
      Array.isArray(advancedData)
    ) {
      return undefined;
    }

    const aiScore = advancedData.aiScore;
    return typeof aiScore === 'number' ? aiScore : undefined;
  }

  private isValidatedModel(advancedData: Prisma.JsonValue): boolean {
    if (
      advancedData === null ||
      typeof advancedData !== 'object' ||
      Array.isArray(advancedData)
    ) {
      return false;
    }
    const quality = advancedData.modelQuality;
    return (
      quality !== null &&
      typeof quality === 'object' &&
      !Array.isArray(quality) &&
      quality.validated === true
    );
  }
}
