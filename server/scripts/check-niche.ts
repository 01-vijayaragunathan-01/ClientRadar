import { ensureNiche } from '../src/services/niches.service';
import { prisma } from '../src/lib/prisma';

(async () => {
  const u = await prisma.user.findFirst({ where: { email: 'vijay@gmail.com' } });
  if (!u) { console.log('user missing'); return; }
  const n = await ensureNiche(u.id);
  console.log('niche after backfill:', n ? n.name : 'STILL NONE');
  if (n) console.log('  services:', n.services, '| active:', n.isActive);
  await prisma.$disconnect();
})();
