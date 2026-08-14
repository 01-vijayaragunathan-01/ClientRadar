// Creates the schema in the dedicated end-to-end database before the browsers
// start. Kept separate from the unit-test database so the two suites can run
// concurrently without truncating each other's rows.

import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import path from 'node:path';

export default function globalSetup() {
  const server = path.resolve(__dirname, '../../server');

  for (const suffix of ['', '-journal']) {
    rmSync(path.join(server, 'prisma', `e2e.db${suffix}`), { force: true });
  }

  execFileSync('npx', ['prisma', 'db', 'push', '--skip-generate', '--accept-data-loss'], {
    cwd: server,
    stdio: 'pipe',
    shell: process.platform === 'win32',
    env: { ...process.env, DATABASE_URL: 'file:./prisma/e2e.db' },
    timeout: 120_000,
  });
}
