// ─── Test database helpers ────────────────────────────────────────────────────
// Integration tests run against a real SQLite file (prisma/test.db), never
// against Turso. tests/setup.ts rewrites DATABASE_URL before any application
// module loads, so Prisma cannot reach production data even by accident.

import { prisma } from '../../src/lib/prisma';

/**
 * Empties every table between tests. Order matters: children before parents,
 * or the foreign keys reject the delete.
 */
export async function resetDatabase(): Promise<void> {
  await prisma.discoveryRun.deleteMany();
  await prisma.lead.deleteMany();
  await prisma.business.deleteMany();
  await prisma.providerNiche.deleteMany();
  await prisma.providerProfile.deleteMany();
  await prisma.user.deleteMany();
  await prisma.appSetting.deleteMany();
}

export async function disconnect(): Promise<void> {
  await prisma.$disconnect();
}

export { prisma };
