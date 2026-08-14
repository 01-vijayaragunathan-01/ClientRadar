// ─── Error handling ───────────────────────────────────────────────────────────

import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../utils/errors';
import { sendError } from '../utils/http';
import { env } from '../config/env';

export const notFoundHandler: RequestHandler = (req, res) => {
  sendError(res, 404, 'NOT_FOUND', `No route matches ${req.method} ${req.originalUrl}`);
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    sendError(
      res,
      400,
      'VALIDATION_ERROR',
      'Some fields need attention.',
      err.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message }))
    );
    return;
  }

  if (err instanceof AppError) {
    sendError(res, err.status, err.code, err.message, err.details);
    return;
  }

  // Anything reaching here is unexpected. Log the detail server-side and answer
  // with a generic message so internals are not leaked to the client.
  // eslint-disable-next-line no-console
  console.error('Unhandled error:', err);

  sendError(
    res,
    500,
    'INTERNAL_ERROR',
    env.isProduction ? 'Something went wrong. Please try again.' : String(err)
  );
};
