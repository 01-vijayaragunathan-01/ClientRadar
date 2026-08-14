// Emits the full schema as SQL, for applying to a Turso database.
//
// `prisma migrate deploy` talks to SQLite through its own engine and cannot go
// over the libSQL network protocol, so migrations are applied to Turso with the
// Turso CLI instead:
//
//   npm run turso:schema > schema.sql
//   turso db shell <your-db> < schema.sql
//
// The output is generated from prisma/schema.prisma, so it always matches the
// models the application expects.

import { execFileSync } from 'node:child_process';

try {
  const sql = execFileSync(
    'npx',
    [
      'prisma',
      'migrate',
      'diff',
      '--from-empty',
      '--to-schema-datamodel',
      'prisma/schema.prisma',
      '--script',
    ],
    { encoding: 'utf8', shell: process.platform === 'win32' }
  );

  process.stdout.write(sql);
} catch (error) {
  console.error('Could not generate schema SQL:', error instanceof Error ? error.message : error);
  process.exit(1);
}
