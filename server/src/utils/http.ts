// ─── Response helpers ─────────────────────────────────────────────────────────
// Every endpoint answers with the same envelope so the client has exactly one
// shape to branch on.

import type { NextFunction, Request, RequestHandler, Response } from 'express';

export interface SuccessBody<T> {
  success: true;
  data: T;
}

export interface ErrorBody {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export function sendSuccess<T>(res: Response, data: T, status = 200): void {
  const body: SuccessBody<T> = { success: true, data };
  res.status(status).json(body);
}

export function sendError(
  res: Response,
  status: number,
  code: string,
  message: string,
  details?: unknown
): void {
  const body: ErrorBody = { success: false, error: { code, message, ...(details ? { details } : {}) } };
  res.status(status).json(body);
}

/**
 * Express 4 does not forward rejections from async handlers, so an awaited
 * failure would hang the request instead of reaching the error middleware.
 */
export const asyncHandler =
  (handler: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler =>
  (req, res, next) => {
    handler(req, res, next).catch(next);
  };
