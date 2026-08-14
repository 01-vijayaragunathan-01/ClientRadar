// ─── Global setup ─────────────────────────────────────────────────────────────
// Runs once, in the main Vitest process, before any worker starts.
//
// Creating the schema here rather than in a per-file `beforeAll` matters for two
// reasons: it happens once instead of once per test file, and it runs outside a
// worker thread. Spawning the Prisma CLI from inside a worker hung past the
// hook timeout even though the same command takes ~5s on its own.

import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import path from 'node:path';

const TEST_DB = path.resolve(__dirname, '../prisma/test.db');

export default function setup() {
  // Start from a clean file so a schema change never leaves a stale column
  // behind and produces a confusing failure three tests later.
  for (const suffix of ['', '-journal']) {
    rmSync(`${TEST_DB}${suffix}`, { force: true });
  }

  execFileSync('npx', ['prisma', 'db', 'push', '--skip-generate', '--accept-data-loss'], {
    cwd: path.resolve(__dirname, '..'),
    stdio: 'pipe',
    shell: process.platform === 'win32',
    env: { ...process.env, DATABASE_URL: 'file:./prisma/test.db' },
    timeout: 120000,
  });
}
