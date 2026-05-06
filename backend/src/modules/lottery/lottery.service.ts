import { Injectable, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../../infra/database/prisma.service';

@Injectable()
export class LotteryService implements OnModuleInit {
  constructor(private prisma: PrismaService) {}

  async onModuleInit() {
    await this.seedLotteries();
    await this.seedStrategies();
  }

  private async seedLotteries() {
    const lotteries = [
      { 
        name: 'megasena', 
        totalNumbers: 60, 
        minNumbers: 6, 
        maxNumbers: 20,
        config: { type: 'simple' }
      },
      { 
        name: 'quina', 
        totalNumbers: 80, 
        minNumbers: 5, 
        maxNumbers: 15,
        config: { type: 'simple' }
      },
      { 
        name: 'lotofacil', 
        totalNumbers: 25, 
        minNumbers: 15, 
        maxNumbers: 20,
        config: { type: 'simple' }
      },
      { 
        name: 'lotomania', 
        totalNumbers: 100, 
        minNumbers: 50, 
        maxNumbers: 50,
        config: { type: 'fixed' }
      },
      { 
        name: 'timemania', 
        totalNumbers: 80, 
        minNumbers: 10, 
        maxNumbers: 10,
        config: { type: 'with_special', specialLabel: 'Time do Coração', specialRange: 80 }
      },
      { 
        name: 'duplasena', 
        totalNumbers: 50, 
        minNumbers: 6, 
        maxNumbers: 15,
        config: { type: 'simple' }
      },
      { 
        name: 'diadesorte', 
        totalNumbers: 31, 
        minNumbers: 7, 
        maxNumbers: 15,
        config: { type: 'with_special', specialLabel: 'Mês da Sorte', specialRange: 12 }
      },
      { 
        name: 'supersete', 
        totalNumbers: 10, 
        minNumbers: 7, 
        maxNumbers: 21,
        config: { type: 'columns', columns: 7, maxPerColumn: 3 }
      },
      { 
        name: 'maismilionaria', 
        totalNumbers: 50, 
        minNumbers: 6, 
        maxNumbers: 6,
        config: { type: 'with_special_count', specialLabel: 'Trevos', specialRange: 6, specialCount: 2 }
      },
      { 
        name: 'federal', 
        totalNumbers: 1, 
        minNumbers: 1, 
        maxNumbers: 1,
        config: { type: 'passive' }
      },
      { 
        name: 'loteca', 
        totalNumbers: 14, 
        minNumbers: 14, 
        maxNumbers: 14,
        config: { type: 'matches', matches: 14 }
      },
    ];

    for (const lot of lotteries) {
      await this.prisma.lottery.upsert({
        where: { name: lot.name },
        update: { 
          totalNumbers: lot.totalNumbers,
          minNumbers: lot.minNumbers,
          maxNumbers: lot.maxNumbers,
          config: lot.config as any
        },
        create: lot as any,
      });
    }
  }

  private async seedStrategies() {
    const defaultStrategies = [
      {
        name: 'Equilibrada (3P/3I)',
        rules: { even: 3, odd: 3, min_sum: 100, max_sum: 250, max_consecutive: 2 },
      },
      {
        name: 'Conservadora',
        rules: { even: 4, odd: 2, min_sum: 120, max_sum: 230, max_consecutive: 1 },
      },
    ];

    for (const strat of defaultStrategies) {
      await this.prisma.strategy.upsert({
        where: { name: strat.name },
        update: { rules: strat.rules as any },
        create: { name: strat.name, rules: strat.rules as any },
      });
    }
  }


  async findAll() {
    return this.prisma.lottery.findMany();
  }

  async findByName(name: string) {
    return this.prisma.lottery.findUnique({ where: { name: name.toLowerCase() } });
  }
}
