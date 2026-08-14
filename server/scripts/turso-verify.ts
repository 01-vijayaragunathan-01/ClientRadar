// Reads the Turso database directly, bypassing Prisma and the API, to confirm
// what is actually stored in the cloud rather than what the app believes.

import { createClient } from '@libsql/client';
import 'dotenv/config';

const url = process.env.DATABASE_URL ?? '';

if (!url.startsWith('libsql://') && !url.startsWith('http')) {
  console.error('DATABASE_URL is not a Turso URL — nothing to verify.');
  process.exit(1);
}

(async () => {
  const client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });

  console.log('host:', url.replace(/(libsql:\/\/[^.]{0,12})[^.]*/, '$1…'));
  console.log();

  for (const table of [
    'User',
    'ProviderNiche',
    'ProviderProfile',
    'Business',
    'Lead',
    'DiscoveryRun',
    'AppSetting',
  ]) {
    const { rows } = await client.execute(`SELECT COUNT(*) AS n FROM "${table}"`);
    console.log(`  ${table.padEnd(16)} ${rows[0].n}`);
  }

  console.log('\nmost recent user (password column shown to prove it is a hash):');
  const users = await client.execute(
    'SELECT email, passwordHash, createdAt FROM "User" ORDER BY createdAt DESC LIMIT 2'
  );
  for (const u of users.rows) {
    console.log(`  ${u.email}`);
    console.log(`    ${String(u.passwordHash).slice(0, 34)}…  (${String(u.passwordHash).length} chars)`);
  }

  console.log('\nmost recent leads:');
  const leads = await client.execute(
    'SELECT l.score, b.name, b.city FROM "Lead" l JOIN "Business" b ON b.id = l.businessId ORDER BY l.createdAt DESC LIMIT 3'
  );
  for (const l of leads.rows) console.log(`  ${l.score}  ${l.name} · ${l.city}`);

  console.log('\nmost recent search history:');
  const runs = await client.execute(
    'SELECT source, category, area, scanned, created, durationMs FROM "DiscoveryRun" ORDER BY createdAt DESC LIMIT 3'
  );
  for (const r of runs.rows) {
    console.log(`  ${String(r.source).padEnd(14)} ${String(r.category).padEnd(10)} ${r.area} — scanned ${r.scanned}, created ${r.created}, ${r.durationMs}ms`);
  }

  client.close();
})();
