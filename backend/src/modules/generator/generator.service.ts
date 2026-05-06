import { Injectable, Logger } from '@nestjs/common';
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
    if (!lottery) throw new Error('Lottery not found');

    const config = lottery.config as any;
    const numbersToPick = quantity || lottery.minNumbers;

    // Validation
    if (numbersToPick < lottery.minNumbers || numbersToPick > lottery.maxNumbers) {
      throw new Error(`Invalid quantity for ${lotteryName}. Allowed: ${lottery.minNumbers}-${lottery.maxNumbers}`);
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
    const statsMap = {};
    stats.forEach(s => {
      statsMap[s.number] = s.advancedData || {};
    });

    const specialItems = this.generateSpecialItems(config);

    const isDuplaSena = lotteryName.toLowerCase().replace(/[^a-z0-9]/g, '') === 'duplasena';
    const quantityToGenerate = isDuplaSena ? 2 : 1;

    try {
      this.logger.log(`Using Genetic Algorithm for ${lotteryName} (qty: ${quantityToGenerate})`);
      const geneticGames = await this.runGeneticAlgorithm(lottery.totalNumbers, numbersToPick, statsMap, quantityToGenerate);
      
      if (geneticGames && geneticGames.length > 0) {
        // For Dupla Sena, combine the games. For others, just take the first.
        const finalNumbers = isDuplaSena && geneticGames.length >= 2 
          ? [...geneticGames[0].sort((a, b) => a - b), ...geneticGames[1].sort((a, b) => a - b)]
          : geneticGames[0].sort((a, b) => a - b);

        return this.prisma.generatedGame.create({
          data: {
            lotteryId: lottery.id,
            numbers: finalNumbers,
            specialItems,
            strategyUsed: 'genetic_algorithm',
          },
        });
      }
    } catch (e) {
      this.logger.error(`Genetic Algorithm failed, falling back to heuristic: ${e.message}`);
    }

    // Standard pool generation (Fallback)
    const frequencies = stats.sort((a, b) => b.frequency - a.frequency);
    const delayed = stats.sort((a, b) => b.delay - a.delay);

    // Dynamic sum range calculation
    const avg = (1 + lottery.totalNumbers) / 2;
    const expectedSum = avg * numbersToPick;
    
    // Calculate adaptive max_consecutive based on pick size
    let adaptiveMaxConsecutive = 2;
    if (numbersToPick >= 50) adaptiveMaxConsecutive = 10;
    else if (numbersToPick >= 15) adaptiveMaxConsecutive = 4;

    let defaultRules: StrategyRules = {
      even: Math.floor(numbersToPick / 2),
      odd: Math.ceil(numbersToPick / 2),
      min_sum: Math.floor(expectedSum * 0.7),
      max_sum: Math.ceil(expectedSum * 1.3),
      max_consecutive: adaptiveMaxConsecutive,
    };

    let rules = { ...defaultRules };
    if (strategyId) {
      const strategy = await this.prisma.strategy.findUnique({ where: { id: strategyId } });
      if (strategy) rules = { ...defaultRules, ...(strategy.rules as unknown as StrategyRules) };
    }

    const generateOneGame = () => {
      let game: number[] = [];
      let attempts = 0;
      const maxAttempts = 1000; 
      let currentRules = { ...rules };
      
      while (attempts < maxAttempts) {
        game = this.generateGame(lottery.totalNumbers, numbersToPick, frequencies, delayed, currentRules);
        if (this.validateGame(game, currentRules, lottery.name)) break;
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

    const firstGame = generateOneGame();
    let finalNumbers = firstGame;

    if (isDuplaSena) {
      const secondGame = generateOneGame();
      finalNumbers = [...firstGame, ...secondGame];
    }

    return this.prisma.generatedGame.create({
      data: {
        lotteryId: lottery.id,
        numbers: finalNumbers,
        specialItems,
        strategyUsed: strategyId || 'default',
      },
    });
  }

  private generateSpecialItems(config: any): any {
    if (!config) return null;

    if (config.type === 'with_special') {
      return { [config.specialLabel]: Math.floor(Math.random() * config.specialRange) + 1 };
    } 
    
    if (config.type === 'with_special_count') {
      const items = new Set<number>();
      while (items.size < config.specialCount) {
        items.add(Math.floor(Math.random() * config.specialRange) + 1);
      }
      return { [config.specialLabel]: Array.from(items) };
    }

    return null;
  }

  private generateMatches(lottery: any) {
    const outcomes = ['1', 'X', '2'];
    const results = Array.from({ length: 14 }).map(() => outcomes[Math.floor(Math.random() * 3)]);
    return this.prisma.generatedGame.create({
      data: {
        lotteryId: lottery.id,
        numbers: [],
        specialItems: { matches: results },
        strategyUsed: 'random',
      },
    });
  }

  private generateColumns(lottery: any, total: number) {
    const config = lottery.config as any;
    const cols = Array.from({ length: 7 }).map(() => [Math.floor(Math.random() * 10)]); 
    let currentTotal = 7;

    while (currentTotal < total) {
      const colIdx = Math.floor(Math.random() * 7);
      if (cols[colIdx].length < config.maxPerColumn) {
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

  private generateGame(total: number, pick: number, freq: any[], delay: any[], rules: StrategyRules) {
    const pool = new Set<number>();
    const slice = Math.floor(pick / 3);

    const topFreq = freq.slice(0, 15);
    if (topFreq.length > 0) {
      for (let i = 0; i < slice; i++) {
          const item = topFreq[Math.floor(Math.random() * topFreq.length)];
          if (item?.number) pool.add(item.number);
      }
    }

    const topDelay = delay.slice(0, 15);
    if (topDelay.length > 0) {
      let delaySafety = 0;
      while (pool.size < slice * 2 && pool.size < pick && delaySafety < 100) {
          const item = topDelay[Math.floor(Math.random() * topDelay.length)];
          if (item?.number) pool.add(item.number);
          delaySafety++;
      }
    }

    let safetyCounter = 0;
    while (pool.size < pick && safetyCounter < 2000) {
      pool.add(Math.floor(Math.random() * total) + 1);
      safetyCounter++;
    }

    return Array.from(pool);
  }

  private validateGame(numbers: number[], rules: StrategyRules, lName: string): boolean {
    const sorted = [...numbers].sort((a, b) => a - b);
    const evens = sorted.filter(n => n % 2 === 0).length;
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

  private async runGeneticAlgorithm(total: number, pick: number, stats: any, quantity: number): Promise<number[][]> {
    const { spawn } = require('child_process');
    const path = require('path');

    return new Promise((resolve, reject) => {
      const scriptPath = path.join(process.cwd(), 'analysis/genetic_generator.py');
      const py = spawn('py', [scriptPath]);
      
      let dataString = '';
      let errorString = '';

      py.stdin.write(JSON.stringify({ total, pick, stats, quantity }));
      py.stdin.end();

      py.stdout.on('data', (data) => {
        dataString += data.toString();
      });

      py.stderr.on('data', (data) => {
        errorString += data.toString();
      });

      py.on('close', (code) => {
        if (code !== 0) {
          reject(new Error(`GA script failed with code ${code}: ${errorString}`));
          return;
        }
        try {
          const results = JSON.parse(dataString);
          if (results.error) reject(new Error(results.error));
          else resolve(results);
        } catch (e) {
          reject(new Error(`Failed to parse GA results: ${e.message}`));
        }
      });
    });
  }

  async getHistory(startDate?: string, endDate?: string) {
    const where: any = {};
    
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
