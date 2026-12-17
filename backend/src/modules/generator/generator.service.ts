import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { spawn } from 'node:child_process';
import { join } from 'node:path';
import type { Lottery, Prisma } from '@prisma/client';
import { PrismaService } from '../../infra/database/prisma.service';
import { LotteryService } from '../lottery/lottery.service';
import { StatsService } from '../stats/stats.service';

interface StrategyRules {
  even: number;
  odd: number;
  min_sum: number;
  max_sum: number;
  max_consecutive: number;
}

interface LotteryConfig {
  type?: string;
  numberMin?: number;
  numberMax?: number;
  maxPerColumn?: number;
  specialCount?: number;
  specialLabel?: string;
  specialRange?: number;
}

type StatsPayload = Record<number, Prisma.JsonValue>;

@Injectable()
export class GeneratorService {
  private readonly logger = new Logger(GeneratorService.name);

  constructor(
    private prisma: PrismaService,
    private lotteryService: LotteryService,
    private statsService: StatsService,
  ) {}

  async generate(lotteryName: string, quantity?: number, strategyId?: string) {
    const lottery = await this.lotteryService.findByName(lotteryName);
    if (!lottery) throw new NotFoundException('Loteria nao encontrada');

    const config = lottery.config as LotteryConfig | null;
    const numbersToPick = quantity || lottery.minNumbers;
    const numberMin = config?.numberMin ?? 1;
    const numberMax = config?.numberMax ?? lottery.totalNumbers;

    // Validation
    if (
      numbersToPick < lottery.minNumbers ||
      numbersToPick > lottery.maxNumbers
    ) {
      throw new Error(
        `Invalid quantity for ${lotteryName}. Allowed: ${lottery.minNumbers}-${lottery.maxNumbers}`,
      );
    }

    // Special handling for matches (Loteca) or columns (Super Sete)
    if (config?.type === 'matches') {
      return this.generateMatches(lottery);
    }

    if (config?.type === 'columns') {
      return this.generateColumns(lottery, numbersToPick);
    }

    // Standard pool generation using Genetic Algorithm
    const stats = await this.statsService.getStats(lotteryName);
    const statsMap: StatsPayload = {};
    stats.forEach((s) => {
      statsMap[s.number] = s.advancedData || {};
    });
    const hasValidatedModel = stats.some((stat) => {
      const data = stat.advancedData;
      if (data === null || typeof data !== 'object' || Array.isArray(data))
        return false;
      const quality = data.modelQuality;
      return (
        quality !== null &&
        typeof quality === 'object' &&
        !Array.isArray(quality) &&
        quality.validated === true
      );
    });

    const specialItems = this.generateSpecialItems(config);

    try {
      if (!hasValidatedModel || numberMin !== 1)
        throw new Error('Modelo preditivo nao validado');
      this.logger.log(`Using validated model for ${lotteryName}`);
      const geneticGames = await this.runGeneticAlgorithm(
        lottery.totalNumbers,
        numbersToPick,
        statsMap,
        1,
      );

      if (geneticGames && geneticGames.length > 0) {
        const finalNumbers = [...geneticGames[0]].sort((a, b) => a - b);

        return this.prisma.generatedGame.create({
          data: {
            lotteryId: lottery.id,
            numbers: finalNumbers,
            specialItems,
            strategyUsed: 'validated_model',
          },
        });
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Erro desconhecido';
      this.logger.warn(`Using balanced random generation: ${message}`);
    }

    // Dynamic sum range calculation
    const avg = (numberMin + numberMax) / 2;
    const expectedSum = avg * numbersToPick;

    // Calculate adaptive max_consecutive based on pick size
    let adaptiveMaxConsecutive = 2;
    if (numbersToPick >= 50) adaptiveMaxConsecutive = 10;
    else if (numbersToPick >= 15) adaptiveMaxConsecutive = 4;

    const defaultRules: StrategyRules = {
      even: Math.floor(numbersToPick / 2),
      odd: Math.ceil(numbersToPick / 2),
      min_sum: Math.floor(expectedSum * 0.7),
      max_sum: Math.ceil(expectedSum * 1.3),
      max_consecutive: adaptiveMaxConsecutive,
    };

    let rules = { ...defaultRules };
    if (strategyId) {
      const strategy = await this.prisma.strategy.findUnique({
        where: { id: strategyId },
      });
      if (strategy)
        rules = {
          ...defaultRules,
          ...(strategy.rules as unknown as StrategyRules),
        };
    }

    const generateOneGame = () => {
      let game: number[] = [];
      let attempts = 0;
      const maxAttempts = 1000;
      const currentRules = { ...rules };

      while (attempts < maxAttempts) {
        game = this.generateGame(numberMin, numberMax, numbersToPick);
        if (this.validateGame(game, currentRules)) break;
        attempts++;

        if (attempts === 200) {
          currentRules.min_sum -= 100;
          currentRules.max_sum += 100;
          currentRules.max_consecutive += 2;
        }

        if (attempts === 500) {
          currentRules.max_consecutive = 20;
          currentRules.even = 0;
          currentRules.odd = 0;
        }
      }
      return game.sort((a, b) => a - b);
    };

    const finalNumbers = generateOneGame();

    return this.prisma.generatedGame.create({
      data: {
        lotteryId: lottery.id,
        numbers: finalNumbers,
        specialItems,
        strategyUsed: strategyId || 'balanced_random',
      },
    });
  }

  private generateSpecialItems(
    config: LotteryConfig | null,
  ): Prisma.InputJsonValue | undefined {
    if (!config) return undefined;

    if (
      config.type === 'with_special' &&
      config.specialLabel &&
      config.specialRange
    ) {
      return {
        [config.specialLabel]:
          Math.floor(Math.random() * config.specialRange) + 1,
      };
    }

    if (
      config.type === 'with_special_count' &&
      config.specialLabel &&
      config.specialRange &&
      config.specialCount
    ) {
      const items = new Set<number>();
      while (items.size < config.specialCount) {
        items.add(Math.floor(Math.random() * config.specialRange) + 1);
      }
      return { [config.specialLabel]: Array.from(items) };
    }

    return undefined;
  }

  private generateMatches(lottery: Lottery) {
    const outcomes = ['1', 'X', '2'];
    const results = Array.from({ length: 14 }).map(
      () => outcomes[Math.floor(Math.random() * 3)],
    );
    return this.prisma.generatedGame.create({
      data: {
        lotteryId: lottery.id,
        numbers: [],
        specialItems: { matches: results },
        strategyUsed: 'random',
      },
    });
  }

  private generateColumns(lottery: Lottery, total: number) {
    const config = lottery.config as LotteryConfig;
    const maxPerColumn = config.maxPerColumn ?? 3;
    const cols = Array.from({ length: 7 }).map(() => [
      Math.floor(Math.random() * 10),
    ]);
    let currentTotal = 7;

    while (currentTotal < total) {
      const colIdx = Math.floor(Math.random() * 7);
      if (cols[colIdx].length < maxPerColumn) {
        let num = Math.floor(Math.random() * 10);
        while (cols[colIdx].includes(num)) num = Math.floor(Math.random() * 10);
        cols[colIdx].push(num);
        currentTotal++;
      }
    }

    return this.prisma.generatedGame.create({
      data: {
        lotteryId: lottery.id,
        numbers: [],
        specialItems: { columns: cols },
        strategyUsed: 'balanced_cols',
      },
    });
  }

  private generateGame(minimum: number, maximum: number, pick: number) {
    const available = Array.from(
      { length: maximum - minimum + 1 },
      (_, index) => minimum + index,
    );
    for (let index = available.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [available[index], available[swapIndex]] = [
        available[swapIndex],
        available[index],
      ];
    }
    return available.slice(0, pick);
  }

  private validateGame(numbers: number[], rules: StrategyRules): boolean {
    const sorted = [...numbers].sort((a, b) => a - b);
    const evens = sorted.filter((n) => n % 2 === 0).length;
    const odds = sorted.length - evens;

    if (rules.even && Math.abs(evens - rules.even) > 1) return false;
    if (rules.odd && Math.abs(odds - rules.odd) > 1) return false;

    const sum = sorted.reduce((a, b) => a + b, 0);
    if (sum < rules.min_sum || sum > rules.max_sum) return false;

    let consecutiveCount = 1;
    let maxFound = 1;
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i] === sorted[i - 1] + 1) {
        consecutiveCount++;
        maxFound = Math.max(maxFound, consecutiveCount);
      } else {
        consecutiveCount = 1;
      }
    }

    if (maxFound > rules.max_consecutive) return false;

    return true;
  }

  private async runGeneticAlgorithm(
    total: number,
    pick: number,
    stats: StatsPayload,
    quantity: number,
  ): Promise<number[][]> {
    return new Promise((resolve, reject) => {
      const scriptPath = join(process.cwd(), 'analysis/genetic_generator.py');
      const py = spawn(process.env.PYTHON_EXECUTABLE || 'py', [scriptPath]);

      let dataString = '';
      let errorString = '';

      py.stdin.write(JSON.stringify({ total, pick, stats, quantity }));
      py.stdin.end();

      py.stdout.on('data', (data: Buffer) => {
        dataString += data.toString();
      });

      py.stderr.on('data', (data: Buffer) => {
        errorString += data.toString();
      });

      py.on('close', (code) => {
        if (code !== 0) {
          reject(
            new Error(`GA script failed with code ${code}: ${errorString}`),
          );
          return;
        }
        try {
          const results: unknown = JSON.parse(dataString);
          if (
            typeof results === 'object' &&
            results !== null &&
            !Array.isArray(results) &&
            'error' in results
          ) {
            reject(new Error(String(results.error)));
          } else if (
            Array.isArray(results) &&
            results.every(
              (game) =>
                Array.isArray(game) &&
                game.every((number) => typeof number === 'number'),
            )
          ) {
            resolve(results);
          } else {
            reject(new Error('GA returned an invalid payload'));
          }
        } catch (error) {
          const message =
            error instanceof Error ? error.message : 'Erro desconhecido';
          reject(new Error(`Failed to parse GA results: ${message}`));
        }
      });
    });
  }

  async getHistory(startDate?: string, endDate?: string) {
    const where: Prisma.GeneratedGameWhereInput = {};

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) {
        where.createdAt.gte = new Date(startDate);
      }
      if (endDate) {
        const endDay = new Date(endDate);
        endDay.setHours(23, 59, 59, 999);
        where.createdAt.lte = endDay;
      }
    }

    return this.prisma.generatedGame.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: { lottery: true },
    });
  }

  async clearHistory() {
    return this.prisma.generatedGame.deleteMany();
  }
}
