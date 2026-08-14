// ─── Test environment ─────────────────────────────────────────────────────────
// Loaded by Vitest before any test file.
//
// The critical job here is pointing the suite at a throwaway SQLite file. The
// development database now lives on Turso and holds real accounts and leads;
// a test run that truncated it would destroy live data. Setting DATABASE_URL
// before any application module is imported guarantees Prisma never sees the
// production URL, because `lib/prisma.ts` reads it at module load.

import { config } from 'dotenv';
import path from 'node:path';

// Load .env first so real API keys are available to any test that opts into
// hitting a live service, then override the values that must not be reused.
config({ path: path.resolve(__dirname, '../.env') });

process.env.NODE_ENV = 'test';

// A local file, never Turso. Relative to server/ because that is Prisma's cwd.
process.env.DATABASE_URL = 'file:./prisma/test.db';
delete process.env.TURSO_AUTH_TOKEN;

// Deterministic auth config so token tests do not depend on a developer's .env.
process.env.AUTH_SECRET = 'test-secret-not-used-anywhere-else-0123456789abcdef';
process.env.AUTH_TOKEN_TTL = '1h';
process.env.FRONTEND_URL = 'http://localhost:5173';
process.env.ADMIN_EMAILS = 'admin@clientradar.test';

// AI is disabled by default so unit tests never make a network call and never
// spend quota. Individual tests re-enable it explicitly when that is the point.
delete process.env.OPENROUTER_API_KEY;
delete process.env.YOUTUBE_API_KEY;
