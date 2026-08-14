// Creates the schema on the configured Turso database.
//
// Uses the libSQL client directly rather than the Turso CLI, so the whole setup
// runs from npm without a separate install. Statements are generated from
// prisma/schema.prisma, so what lands on Turso always matches the models the
// application expects.
//
//   npm run turso:push

import { execFileSync } from 'node:child_process';
import { createClient } from '@libsql/client';
import 'dotenv/config';

const url = process.env.DATABASE_URL ?? '';
const authToken = process.env.TURSO_AUTH_TOKEN;

if (!url.startsWith('libsql://') && !url.startsWith('http')) {
  console.error(`DATABASE_URL is not a Turso URL (${url || 'empty'}). Nothing to push.`);
  process.exit(1);
}

/** Splits generated SQL into statements, ignoring comment-only lines. */
function toStatements(sql: string): string[] {
  return sql
    .split(';')
    .map((s) =>
      s
        .split('\n')
        .filter((line) => !line.trim().startsWith('--'))
        .join('\n')
        .trim()
    )
    .filter((s) => s.length > 0);
}

(async () => {
  console.log('Generating schema from prisma/schema.prisma…');

  const sql = execFileSync(
    'npx',
    ['prisma', 'migrate', 'diff', '--from-empty', '--to-schema-datamodel', 'prisma/schema.prisma', '--script'],
    { encoding: 'utf8', shell: process.platform === 'win32' }
  );

  const statements = toStatements(sql);
  console.log(`  ${statements.length} statements`);

  const client = createClient({ url, authToken });

  console.log('Connecting to Turso…');
  await client.execute('SELECT 1');
  console.log('  connected');

  let created = 0;
  let existed = 0;

  for (const statement of statements) {
    try {
      await client.execute(statement);
      created += 1;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);

      // Re-running the push should be harmless, so an object that is already
      // there is reported rather than treated as a failure.
      if (/already exists/i.test(message)) {
        existed += 1;
        continue;
      }

      console.error('\nFailed on statement:\n', statement.slice(0, 300));
      console.error('\n', message);
      process.exit(1);
    }
  }

  console.log(`\nApplied: ${created} created, ${existed} already present`);

  const tables = await client.execute(
    "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
  );
  console.log('Tables on Turso:', tables.rows.map((r) => r.name).join(', '));

  client.close();
})();
