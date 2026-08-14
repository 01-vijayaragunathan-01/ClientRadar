// ─── Server entry point ───────────────────────────────────────────────────────

import { createApp } from './app';
import { env } from './config/env';
import { prisma } from './lib/prisma';

const app = createApp();

const server = app.listen(env.PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`ClientRadar API listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
});

// Close the HTTP listener before the database handle, so in-flight requests can
// finish instead of failing on a disconnected client.
async function shutdown(signal: string): Promise<void> {
  // eslint-disable-next-line no-console
  console.log(`\n${signal} received, shutting down.`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
