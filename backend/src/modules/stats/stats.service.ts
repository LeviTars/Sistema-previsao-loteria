import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../infra/database/prisma.service';
import { LotteryService } from '../lottery/lottery.service';
import { exec } from 'child_process';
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

    const allDraws = await this.prisma.draw.findMany({
      where: { lotteryId: lottery.id },
      orderBy: { contestNumber: 'desc' },
    });

    if (allDraws.length === 0) return;

    // Reset stats or calculate from fresh
    const frequencyMap = new Map<number, number>();
    const lastDrawnMap = new Map<number, Date>();

    allDraws.forEach(draw => {
      draw.numbers.forEach(num => {
        frequencyMap.set(num, (frequencyMap.get(num) || 0) + 1);
        if (!lastDrawnMap.has(num)) {
          lastDrawnMap.set(num, draw.drawDate);
        }
      });
    });

    const latestContest = allDraws[0].contestNumber;

    for (let i = 1; i <= lottery.totalNumbers; i++) {
      const frequency = frequencyMap.get(i) || 0;
      const lastDate = lastDrawnMap.get(i) || null;
      
      // Calculate delay (difference in contests)
      let delay = 0;
      if (lastDate) {
        const lastAppearance = allDraws.find(d => d.numbers.includes(i));
        if (lastAppearance) {
          delay = latestContest - lastAppearance.contestNumber;
        }
      } else {
        delay = latestContest; // Never appeared
      }

      await this.prisma.numberStats.upsert({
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
      });
    }

    this.logger.log(`Updated stats for ${lotteryName}`);
  }

  async runHeavyAnalysis() {
    return new Promise((resolve, reject) => {
      const orchPath = join(process.cwd(), 'analysis/pipeline_orchestrator.py');
      
      this.logger.log(`Starting analytical pipeline: Orchestrated Execution`);
      
      exec(`py "${orchPath}"`, (error, stdout, stderr) => {
        if (error) {
          this.logger.error(`Pipeline execution error: ${error.message}`);
          return reject(error);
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
      .filter(s => (s.advancedData as any)?.aiScore !== undefined)
      .sort((a, b) => {
        const scoreA = (a.advancedData as any)?.aiScore || 0;
        const scoreB = (b.advancedData as any)?.aiScore || 0;
        return scoreB - scoreA;
      })
      .slice(0, 15); // Return top 15 suggestions
  }
}
