// ─── Prisma client ────────────────────────────────────────────────────────────
// One client per process, reused across reloads.
//
// Two storage modes, chosen by the shape of DATABASE_URL:
//
//   file:./dev.db          local SQLite file, used in development and tests
//   libsql://…turso.io     Turso, used in production
//
// Turso is still SQLite — the same engine and the same migrations — but reached
// over the network, which is what makes it usable from a host with an ephemeral
// filesystem like Render, where a local .db file is wiped on every deploy.

import { PrismaClient } from '@prisma/client';
import { PrismaLibSQL } from '@prisma/adapter-libsql';
import { env } from '../config/env';

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createPrismaClient(): PrismaClient {
  const log: ('error' | 'warn')[] = env.isProduction ? ['error'] : ['error', 'warn'];

  if (env.usesTurso) {
    // The v6 adapter takes connection config directly and manages the
    // underlying libSQL client itself.
    const adapter = new PrismaLibSQL({
      url: env.DATABASE_URL,
      authToken: env.TURSO_AUTH_TOKEN,
    });

    return new PrismaClient({ adapter, log });
  }

  return new PrismaClient({ log });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (!env.isProduction) {
  // In watch mode this module is re-evaluated on every reload; caching the
  // instance stops connection handles accumulating until SQLite refuses new ones.
  globalForPrisma.prisma = prisma;
}
