import { createClient } from '@libsql/client';
import 'dotenv/config';

(async () => {
  const local = createClient({ url: 'file:prisma/dev.db' });
  const cloud = createClient({ url: process.env.DATABASE_URL!, authToken: process.env.TURSO_AUTH_TOKEN });

  const localRows = await local.execute('SELECT * FROM "Business"');
  const cloudIds = new Set(
    (await cloud.execute('SELECT id FROM "Business"')).rows.map((r) => String(r.id))
  );

  const missing = localRows.rows.filter((r) => !cloudIds.has(String(r.id)));
  console.log(`local businesses ${localRows.rows.length} · in cloud ${cloudIds.size} · missing ${missing.length}`);

  const cols = localRows.columns;
  const sql = `INSERT OR IGNORE INTO "Business" (${cols.map((c) => `"${c}"`).join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`;

  for (const row of missing) {
    const rec = row as Record<string, unknown>;
    try {
      await cloud.execute({ sql, args: cols.map((c) => rec[c] ?? null) });
      console.log('  copied:', rec.name);
    } catch (e) {
      console.log('  failed:', rec.name, '-', e instanceof Error ? e.message.slice(0, 70) : e);
    }
  }

  local.close();
  cloud.close();
})();
