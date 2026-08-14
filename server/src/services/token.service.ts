// ─── Session tokens ───────────────────────────────────────────────────────────
// Sessions are stateless JWTs delivered in an HTTP-only cookie. The token is
// never readable from JavaScript, so an XSS bug cannot exfiltrate it, and the
// client never has to store or attach a bearer token by hand.

import jwt, { type SignOptions } from 'jsonwebtoken';
import type { Response } from 'express';
import { env } from '../config/env';

export const SESSION_COOKIE = 'cr_session';

export interface SessionPayload {
  sub: string;
  email: string;
}

export function signSessionToken(payload: SessionPayload): string {
  const options: SignOptions = { expiresIn: env.AUTH_TOKEN_TTL as SignOptions['expiresIn'] };
  return jwt.sign(payload, env.AUTH_SECRET, options);
}

export function verifySessionToken(token: string): SessionPayload | null {
  try {
    const decoded = jwt.verify(token, env.AUTH_SECRET);
    if (typeof decoded === 'string' || !decoded.sub || typeof decoded.sub !== 'string') return null;
    return { sub: decoded.sub, email: String((decoded as jwt.JwtPayload).email ?? '') };
  } catch {
    // Expired, tampered with, or signed by a rotated secret — all are simply
    // "not signed in" from the caller's point of view.
    return null;
  }
}

/**
 * Cookie attributes differ by environment out of necessity, not preference.
 *
 * In development the API and the app share localhost, so `lax` works and also
 * blocks cross-site POSTs, which is what makes CSRF impractical.
 *
 * In production they are different sites — Netlify serves the app, Render the
 * API — and a `lax` cookie is simply not attached to those requests, so every
 * signed-in call would 401. `none` is required for the cookie to cross origins,
 * and browsers only accept `none` together with `secure`, which is fine over
 * HTTPS. CORS is locked to the single FRONTEND_URL origin, so the cookie is
 * still only usable from our own app.
 */
const cookieOptions = {
  httpOnly: true,
  sameSite: env.isProduction ? ('none' as const) : ('lax' as const),
  secure: env.isProduction,
  path: '/',
};

export function setSessionCookie(res: Response, token: string): void {
  res.cookie(SESSION_COOKIE, token, {
    ...cookieOptions,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export function clearSessionCookie(res: Response): void {
  // Attributes must match those used when setting it, or the browser keeps the
  // original cookie and "sign out" silently does nothing.
  res.clearCookie(SESSION_COOKIE, cookieOptions);
}
