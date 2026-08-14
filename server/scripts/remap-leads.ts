// Re-points leads whose business row could not be copied because a row with the
// same externalId already existed in the cloud under a different primary key.
//
// The same real-world business discovered twice gets two different cuids but
// one externalId, which is the unique key that actually identifies it. Matching
// on externalId is therefore the correct join, not the row id.

import { createClient } from '@libsql/client';
import 'dotenv/config';

(async () => {
  const local = createClient({ url: 'file:prisma/dev.db' });
  const cloud = createClient({ url: process.env.DATABASE_URL!, authToken: process.env.TURSO_AUTH_TOKEN });

  const localLeads = await local.execute('SELECT * FROM "Lead"');
  const cloudLeadIds = new Set((await cloud.execute('SELECT id FROM "Lead"')).rows.map((r) => String(r.id)));
  const cloudBizIds = new Set((await cloud.execute('SELECT id FROM "Business"')).rows.map((r) => String(r.id)));

  // externalId -> cloud business id
  const byExternal = new Map(
    (await cloud.execute('SELECT id, externalId FROM "Business"')).rows.map((r) => [
      String(r.externalId),
      String(r.id),
    ])
  );
  const localBizExternal = new Map(
    (await local.execute('SELECT id, externalId FROM "Business"')).rows.map((r) => [
      String(r.id),
      String(r.externalId),
    ])
  );

  const stranded = localLeads.rows.filter(
    (r) => !cloudLeadIds.has(String(r.id)) && !cloudBizIds.has(String(r.businessId))
  );

  console.log(`leads still missing from the cloud: ${stranded.length}`);

  const cols = localLeads.columns;
  const sql = `INSERT OR IGNORE INTO "Lead" (${cols.map((c) => `"${c}"`).join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`;

  let remapped = 0;

  for (const row of stranded) {
    const rec = { ...(row as Record<string, unknown>) };
    const externalId = localBizExternal.get(String(rec.businessId));
    const cloudBusinessId = externalId ? byExternal.get(externalId) : undefined;

    if (!cloudBusinessId) {
      console.log(`  no cloud equivalent for business ${rec.businessId}`);
      continue;
    }

    rec.businessId = cloudBusinessId;

    try {
      await cloud.execute({ sql, args: cols.map((c) => rec[c] ?? null) });
      remapped += 1;
      console.log(`  remapped lead ${rec.id} -> business ${cloudBusinessId}`);
    } catch (e) {
      console.log(`  failed ${rec.id}: ${e instanceof Error ? e.message.slice(0, 70) : e}`);
    }
  }

  const total = await cloud.execute('SELECT COUNT(*) AS n FROM "Lead"');
  console.log(`\nremapped ${remapped} · leads in Turso now: ${total.rows[0].n}`);

  local.close();
  cloud.close();
})();
