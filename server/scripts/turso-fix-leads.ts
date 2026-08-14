// Diagnoses and repairs the Lead rows that failed to import.
//
// The bulk import inserts in batches for speed, but a batch is atomic: a single
// row with a dangling foreign key aborts the other 49 alongside it. This copies
// the missing leads one at a time and reports exactly why any row is rejected,
// instead of losing that detail inside a batch failure.

import { createClient } from '@libsql/client';
import 'dotenv/config';

const TARGET_URL = process.env.DATABASE_URL ?? '';

(async () => {
  const source = createClient({ url: 'file:prisma/dev.db' });
  const target = createClient({ url: TARGET_URL, authToken: process.env.TURSO_AUTH_TOKEN });

  const local = await source.execute('SELECT * FROM "Lead"');
  const { columns } = local;

  const existing = await target.execute('SELECT id FROM "Lead"');
  const have = new Set(existing.rows.map((r) => String(r.id)));

  // What the leads point at, so a dangling reference can be named precisely.
  const userIds = new Set(
    (await target.execute('SELECT id FROM "User"')).rows.map((r) => String(r.id))
  );
  const businessIds = new Set(
    (await target.execute('SELECT id FROM "Business"')).rows.map((r) => String(r.id))
  );
  const nicheIds = new Set(
    (await target.execute('SELECT id FROM "ProviderNiche"')).rows.map((r) => String(r.id))
  );

  const missing = local.rows.filter((r) => !have.has(String(r.id)));
  console.log(`local leads: ${local.rows.length} · already in Turso: ${have.size} · to copy: ${missing.length}\n`);

  const sql = `INSERT OR IGNORE INTO "Lead" (${columns.map((c) => `"${c}"`).join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`;

  let copied = 0;
  const reasons = new Map<string, number>();

  for (const row of missing) {
    const record = row as Record<string, unknown>;

    // Check the references first so the cause is reported even when the insert
    // would fail for the same reason.
    const problems: string[] = [];
    if (!userIds.has(String(record.userId))) problems.push('missing user');
    if (!businessIds.has(String(record.businessId))) problems.push('missing business');
    if (record.nicheId && !nicheIds.has(String(record.nicheId))) problems.push('missing niche');

    if (problems.length > 0) {
      for (const p of problems) reasons.set(p, (reasons.get(p) ?? 0) + 1);
      continue;
    }

    try {
      await target.execute({ sql, args: columns.map((c) => record[c] ?? null) });
      copied += 1;
    } catch (error) {
      const message = error instanceof Error ? error.message.slice(0, 60) : 'unknown';
      reasons.set(message, (reasons.get(message) ?? 0) + 1);
    }
  }

  console.log(`copied: ${copied}`);
  if (reasons.size > 0) {
    console.log('\nskipped, by cause:');
    for (const [reason, count] of reasons) console.log(`  ${count.toString().padStart(4)}  ${reason}`);
  }

  const total = await target.execute('SELECT COUNT(*) AS n FROM "Lead"');
  console.log(`\nleads in Turso now: ${total.rows[0].n}`);

  source.close();
  target.close();
})();
