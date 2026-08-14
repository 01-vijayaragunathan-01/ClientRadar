// ─── requireAuth ──────────────────────────────────────────────────────────────

import type { RequestHandler } from 'express';
import { SESSION_COOKIE, verifySessionToken } from '../services/token.service';
import { unauthenticated } from '../utils/errors';
import { prisma } from '../lib/prisma';

/**
 * Verifies the session cookie and confirms the account still exists before
 * letting a request through. Checking the database matters: a valid signature
 * only proves the token was issued by us, not that the user was not deleted
 * since.
 */
export const requireAuth: RequestHandler = (req, _res, next) => {
  const token = req.cookies?.[SESSION_COOKIE];

  if (!token || typeof token !== 'string') {
    next(unauthenticated());
    return;
  }

  const payload = verifySessionToken(token);
  if (!payload) {
    next(unauthenticated('Your session has expired. Please sign in again.'));
    return;
  }

  prisma.user
    .findUnique({ where: { id: payload.sub }, select: { id: true, email: true } })
    .then((user) => {
      if (!user) {
        next(unauthenticated('Your session is no longer valid.'));
        return;
      }
      req.auth = { userId: user.id, email: user.email };
      next();
    })
    .catch(next);
};
