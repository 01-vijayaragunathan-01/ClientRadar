// ─── Auth controller ──────────────────────────────────────────────────────────

import type { Request, Response } from 'express';
import {
  authenticateUser,
  getUserById,
  markOnboardingComplete,
  registerUser,
} from '../services/auth.service';
import { loginSchema, registerSchema } from '../validators/auth.validators';
import { clearSessionCookie, setSessionCookie, signSessionToken } from '../services/token.service';
import { sendSuccess } from '../utils/http';
import { unauthenticated } from '../utils/errors';

export async function register(req: Request, res: Response): Promise<void> {
  // Only the fields the schema names are read, so extra keys in the body — a
  // `role: "ADMIN"`, for instance — cannot reach the database.
  const input = registerSchema.parse(req.body);
  const user = await registerUser(input);

  setSessionCookie(res, signSessionToken({ sub: user.id, email: user.email }));
  sendSuccess(res, { user }, 201);
}

export async function login(req: Request, res: Response): Promise<void> {
  const input = loginSchema.parse(req.body);
  const user = await authenticateUser(input);

  setSessionCookie(res, signSessionToken({ sub: user.id, email: user.email }));
  sendSuccess(res, { user });
}

export async function logout(_req: Request, res: Response): Promise<void> {
  clearSessionCookie(res);
  sendSuccess(res, { message: 'Signed out.' });
}

export async function me(req: Request, res: Response): Promise<void> {
  const userId = req.auth?.userId;
  if (!userId) throw unauthenticated();

  const user = await getUserById(userId);
  if (!user) throw unauthenticated('Your session is no longer valid.');

  sendSuccess(res, { user });
}

export async function completeOnboarding(req: Request, res: Response): Promise<void> {
  const userId = req.auth?.userId;
  if (!userId) throw unauthenticated();

  const user = await markOnboardingComplete(userId);
  sendSuccess(res, { user });
}
