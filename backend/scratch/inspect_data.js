const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const lotteries = await prisma.lottery.findMany();
  console.log('Lotteries:', JSON.stringify(lotteries, null, 2));

  for (const lot of lotteries) {
    const latestDraw = await prisma.draw.findFirst({
      where: { lotteryId: lot.id },
      orderBy: { contestNumber: 'desc' },
    });
    console.log(`Latest draw for ${lot.name}:`, JSON.stringify({
      contestNumber: latestDraw?.contestNumber,
      numbers: latestDraw?.numbers,
      detailsKeys: latestDraw?.details ? Object.keys(latestDraw.details) : []
    }, null, 2));
    
    if (lot.name.toLowerCase().includes('dupla')) {
       console.log('Dupla Sena Full Details:', JSON.stringify(latestDraw?.details, null, 2));
    }
    if (lot.name.toLowerCase().includes('dia de sorte')) {
       console.log('Dia de Sorte Full Details:', JSON.stringify(latestDraw?.details, null, 2));
    }
    if (lot.name.toLowerCase().includes('timemania')) {
       console.log('Timemania Full Details:', JSON.stringify(latestDraw?.details, null, 2));
    }
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
