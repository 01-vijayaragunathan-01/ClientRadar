// ─── Rate limiting ────────────────────────────────────────────────────────────
// Credential endpoints are the ones worth guarding: they are cheap to call and
// expensive to get wrong. Limits are disabled under test so the suite is not
// throttled by its own fixtures.

import rateLimit from 'express-rate-limit';
import { env } from '../config/env';
import { sendError } from '../utils/http';

const limited = !env.isTest;

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: limited ? 20 : 0,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => !limited,
  handler: (_req, res) => {
    sendError(res, 429, 'RATE_LIMITED', 'Too many attempts. Try again in a few minutes.');
  },
});

export const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: limited ? 200 : 0,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => !limited,
  handler: (_req, res) => {
    sendError(res, 429, 'RATE_LIMITED', 'Too many requests. Slow down and try again.');
  },
});
