import { prisma } from '../src/lib/prisma';

(async () => {
  const runs = await prisma.discoveryRun.findMany({
    orderBy: { createdAt: 'desc' },
    take: 6,
    include: { user: { select: { email: true } } },
  });

  console.log('discovery runs stored:', await prisma.discoveryRun.count());
  console.log();

  for (const r of runs) {
    console.log(`  ${r.createdAt.toISOString().slice(11, 19)}  ${r.source.padEnd(14)} ${r.category.padEnd(14)} ${r.area}`);
    console.log(
      `      scanned ${r.scanned} · seen ${r.alreadySeen} · created ${r.created} · ${r.durationMs}ms` +
        (r.errorMessage ? `  ERROR: ${r.errorMessage.slice(0, 70)}` : '')
    );
  }

  console.log();
  console.log('row counts across every table:');
  for (const [name, count] of [
    ['User', await prisma.user.count()],
    ['ProviderNiche', await prisma.providerNiche.count()],
    ['Lead', await prisma.lead.count()],
    ['Business', await prisma.business.count()],
    ['DiscoveryRun', await prisma.discoveryRun.count()],
    ['AppSetting', await prisma.appSetting.count()],
  ] as const) {
    console.log(`  ${String(name).padEnd(16)} ${count}`);
  }

  await prisma.$disconnect();
})();
