import { createClient } from '@libsql/client';

(async () => {
  const local = createClient({ url: 'file:prisma/dev.db' });
  const orphans = await local.execute(
    'SELECT l.id, l.businessId FROM "Lead" l LEFT JOIN "Business" b ON b.id = l.businessId WHERE b.id IS NULL'
  );
  console.log('leads in the LOCAL file whose business row is missing:', orphans.rows.length);
  for (const r of orphans.rows) console.log('  lead', r.id, '-> business', r.businessId);
  local.close();
})();
