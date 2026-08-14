// ─── Environment configuration ────────────────────────────────────────────────
// Every environment variable the server reads is declared here and validated
// once at boot. A missing or malformed value fails loudly at startup rather
// than as a confusing runtime error under load.

import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),

  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),

  /// Signs session JWTs. Rotating it invalidates every existing session.
  AUTH_SECRET: z.string().min(1, 'AUTH_SECRET is required'),

  /// How long a session cookie stays valid, as an `ms`-style duration.
  AUTH_TOKEN_TTL: z.string().default('7d'),

  /// Browser origin allowed to send credentialed requests.
  FRONTEND_URL: z.string().url().default('http://localhost:5173'),

  /**
   * Extra origins allowed to call the API, comma separated. Useful for a custom
   * domain alongside the Netlify URL. Deploy previews are matched automatically.
   */
  EXTRA_ORIGINS: z.string().default(''),

  /// Optional. Without it the app still runs: profile parsing falls back to a
  /// deterministic keyword extractor, so AI is never a single point of failure.
  OPENROUTER_API_KEY: z.string().optional(),

  /// Any OpenRouter model id. The default is a free-tier model.
  AI_MODEL: z.string().default('nvidia/nemotron-3-super-120b-a12b:free'),

  /**
   * Comma-separated models tried in order when the primary one fails. Which
   * models OpenRouter offers for free changes without notice — a model that
   * worked last week can start answering "unavailable for free" — so a single
   * hardcoded id is a guaranteed future outage.
   */
  AI_MODEL_FALLBACKS: z
    .string()
    .default('openai/gpt-oss-20b:free,nvidia/nemotron-3-nano-30b-a3b:free'),

  /// Which business-data provider backs discovery.
  BUSINESS_DATA_PROVIDER: z.enum(['openstreetmap']).default('openstreetmap'),

  /**
   * Optional. Enables creator discovery via the YouTube Data API v3. Without
   * it, place search still works and creator niches report that they need a
   * key rather than failing obscurely.
   *
   * Free key: console.cloud.google.com → enable "YouTube Data API v3" →
   * Credentials → API key. Free quota is 10,000 units/day.
   */
  YOUTUBE_API_KEY: z.string().optional(),

  /**
   * Set alongside a libsql:// DATABASE_URL to authenticate against Turso.
   * Ignored for local file databases.
   */
  TURSO_AUTH_TOKEN: z.string().optional(),

  /**
   * The only account that may reach /api/admin. Deliberately an env value and
   * not a database column: a role flag in the database can be granted by any
   * write path that touches users, whereas this cannot be escalated at runtime
   * at all. Comma-separate to allow more than one.
   */
  ADMIN_EMAILS: z.string().default('buildforscale@gmail.com'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
  // eslint-disable-next-line no-console
  console.error(`Invalid environment configuration:\n${issues}\n\nCopy .env.example to .env.`);
  process.exit(1);
}

const raw = parsed.data;

// A development fallback secret would silently become a production secret the
// first time someone forgets to set one, so weak secrets are rejected outright
// outside development.
if (raw.NODE_ENV === 'production' && raw.AUTH_SECRET.length < 32) {
  // eslint-disable-next-line no-console
  console.error('AUTH_SECRET must be at least 32 characters in production.');
  process.exit(1);
}

export const env = {
  ...raw,
  isProduction: raw.NODE_ENV === 'production',
  isTest: raw.NODE_ENV === 'test',
  /// Whether a real language model is reachable. Every AI path checks this and
  /// degrades rather than failing.
  aiEnabled: Boolean(raw.OPENROUTER_API_KEY && raw.OPENROUTER_API_KEY.trim().length > 0),

  /// True when DATABASE_URL points at Turso rather than a local file.
  usesTurso: raw.DATABASE_URL.startsWith('libsql://') || raw.DATABASE_URL.startsWith('http'),

  /// Whether creator discovery is available.
  youtubeEnabled: Boolean(raw.YOUTUBE_API_KEY && raw.YOUTUBE_API_KEY.trim().length > 0),

  /// Every origin permitted to send credentialed requests, de-duplicated.
  /// Trailing slashes are stripped because the browser never sends one in the
  /// Origin header, and a stray slash in an env var silently blocks the site.
  allowedOrigins: [raw.FRONTEND_URL, ...raw.EXTRA_ORIGINS.split(',')]
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean)
    .filter((origin, i, all) => all.indexOf(origin) === i),

  /// Normalised admin allow-list, lowercased for case-insensitive comparison.
  adminEmails: raw.ADMIN_EMAILS.split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean),

  /// Primary model first, then each fallback, de-duplicated.
  aiModelChain: [
    raw.AI_MODEL,
    ...raw.AI_MODEL_FALLBACKS.split(',')
      .map((m) => m.trim())
      .filter(Boolean),
  ].filter((model, i, all) => all.indexOf(model) === i),
} as const;
