const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const lot = await prisma.lottery.findFirst({ where: { name: 'duplasena' } });
  if (!lot) {
    console.error('Lottery duplasena not found');
    return;
  }

  const draw = await prisma.draw.findFirst({
    where: { 
      lotteryId: lot.id,
      contestNumber: 2943
    }
  });

  if (!draw) {
    console.error('Draw 2943 not found');
    return;
  }

  const details = draw.details;
  if (!details.listaDezenasSegundoSorteio) {
    console.error('listaDezenasSegundoSorteio not found in details');
    return;
  }

  const combinedRaw = [...(details.listaDezenas || []), ...(details.listaDezenasSegundoSorteio || [])];
  const combinedNumbers = combinedRaw.map(n => parseInt(n, 10)).filter(n => !isNaN(n));

  console.log('Combined numbers:', combinedNumbers);

  await prisma.draw.update({
    where: { id: draw.id },
    data: { numbers: combinedNumbers }
  });

  console.log('Database updated successfully for contest 2943');
}

main().catch(console.error).finally(() => prisma.$disconnect());
