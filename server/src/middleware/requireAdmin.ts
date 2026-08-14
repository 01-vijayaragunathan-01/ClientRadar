// ─── requireAdmin ─────────────────────────────────────────────────────────────

import type { RequestHandler } from 'express';
import { env } from '../config/env';
import { AppError } from '../utils/errors';

/**
 * Gates the admin API to the configured allow-list.
 *
 * Must be mounted *after* `requireAuth`, which is what proves the email on the
 * request belongs to a real, signed-in account. Membership is checked against
 * an environment allow-list rather than a database column, so no request — not
 * even one that manages to write to the users table — can grant itself access.
 */
export const requireAdmin: RequestHandler = (req, _res, next) => {
  const email = req.auth?.email?.toLowerCase();

  if (!email || !env.adminEmails.includes(email)) {
    // Deliberately 404, not 403: confirming that an admin area exists is itself
    // information worth withholding from an ordinary account.
    next(new AppError(404, 'NOT_FOUND', 'Not found.'));
    return;
  }

  next();
};
