// ─── Application errors ───────────────────────────────────────────────────────
// Anything thrown as an AppError is safe to show a client. Everything else is
// treated as unexpected and reported generically, so internal details such as
// query text or stack frames never reach the response body.

export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'INVALID_CREDENTIALS'
  | 'EMAIL_IN_USE'
  | 'UNAUTHENTICATED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'RATE_LIMITED'
  | 'INTERNAL_ERROR';

export class AppError extends Error {
  readonly status: number;
  readonly code: ErrorCode;
  readonly details?: unknown;

  constructor(status: number, code: ErrorCode, message: string, details?: unknown) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const badRequest = (message: string, details?: unknown) =>
  new AppError(400, 'VALIDATION_ERROR', message, details);

export const invalidCredentials = () =>
  // Deliberately identical whether the email is unknown or the password is
  // wrong — distinguishing them turns the login form into an account oracle.
  new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');

export const emailInUse = () =>
  new AppError(409, 'EMAIL_IN_USE', 'An account already exists for that email address.');

export const unauthenticated = (message = 'You must be signed in to do that.') =>
  new AppError(401, 'UNAUTHENTICATED', message);

export const notFound = (message = 'Resource not found.') =>
  new AppError(404, 'NOT_FOUND', message);
