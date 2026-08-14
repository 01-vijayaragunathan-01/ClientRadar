// Copies everything from the local dev.db into Turso.
//
// Run once, after `npm run turso:push` has created the tables:
//
//   npm run turso:import
//
// Existing rows are left alone (INSERT OR IGNORE keyed on primary key), so the
// script is safe to re-run and will not overwrite anything already in the cloud.
// Tables are copied parent-first so foreign keys always resolve.

import { createClient, type Client } from '@libsql/client';
import 'dotenv/config';

const TARGET_URL = process.env.DATABASE_URL ?? '';

if (!TARGET_URL.startsWith('libsql://') && !TARGET_URL.startsWith('http')) {
  console.error('DATABASE_URL must point at Turso to import into it.');
  process.exit(1);
}

/** Parent tables first: a Lead cannot be inserted before its User and Business. */
const TABLES = [
  'AppSetting',
  'User',
  'ProviderNiche',
  'ProviderProfile',
  'Business',
  'Lead',
  'DiscoveryRun',
] as const;

async function copyTable(source: Client, target: Client, table: string): Promise<void> {
  const { rows, columns } = await source.execute(`SELECT * FROM "${table}"`);

  if (rows.length === 0) {
    console.log(`  ${table.padEnd(16)} 0 rows`);
    return;
  }

  const columnList = columns.map((c) => `"${c}"`).join(', ');
  const placeholders = columns.map(() => '?').join(', ');
  const sql = `INSERT OR IGNORE INTO "${table}" (${columnList}) VALUES (${placeholders})`;

  let copied = 0;

  // Batched rather than one round trip per row: this runs over the network, and
  // a few hundred sequential inserts would take minutes.
  const BATCH = 50;
  for (let i = 0; i < rows.length; i += BATCH) {
    const slice = rows.slice(i, i + BATCH);
    await target.batch(
      slice.map((row) => ({ sql, args: columns.map((c) => (row as Record<string, unknown>)[c] ?? null) })),
      'write'
    );
    copied += slice.length;
  }

  console.log(`  ${table.padEnd(16)} ${copied} rows`);
}

(async () => {
  const source = createClient({ url: 'file:prisma/dev.db' });
  const target = createClient({ url: TARGET_URL, authToken: process.env.TURSO_AUTH_TOKEN });

  console.log('Copying local dev.db into Turso…\n');

  for (const table of TABLES) {
    try {
      await copyTable(source, target, table);
    } catch (error) {
      console.error(`  ${table}: ${error instanceof Error ? error.message : error}`);
    }
  }

  console.log('\nTotals now in Turso:');
  for (const table of TABLES) {
    const { rows } = await target.execute(`SELECT COUNT(*) AS n FROM "${table}"`);
    console.log(`  ${table.padEnd(16)} ${rows[0].n}`);
  }

  source.close();
  target.close();
})();
