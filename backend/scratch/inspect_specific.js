const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const games = ['duplasena', 'diadesorte', 'timemania'];
  
  for (const game of games) {
    const lot = await prisma.lottery.findFirst({ where: { name: game } });
    if (!lot) continue;
    
    const draw = await prisma.draw.findFirst({
      where: { lotteryId: lot.id },
      orderBy: { contestNumber: 'desc' },
    });
    
    console.log(`--- ${game.toUpperCase()} ---`);
    console.log('Numbers:', draw?.numbers);
    console.log('Details:', JSON.stringify(draw?.details, null, 2));
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
