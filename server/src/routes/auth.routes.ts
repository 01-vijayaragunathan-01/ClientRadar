// ─── Auth routes ──────────────────────────────────────────────────────────────

import { Router } from 'express';
import * as authController from '../controllers/auth.controller';
import { requireAuth } from '../middleware/requireAuth';
import { authLimiter } from '../middleware/rateLimit';
import { asyncHandler } from '../utils/http';

export const authRouter = Router();

// Credential endpoints get the tighter limiter; reading your own session does
// not, or a page refresh loop would lock a legitimate user out.
authRouter.post('/register', authLimiter, asyncHandler(authController.register));
authRouter.post('/login', authLimiter, asyncHandler(authController.login));
authRouter.post('/logout', asyncHandler(authController.logout));

authRouter.get('/me', requireAuth, asyncHandler(authController.me));
authRouter.post('/complete-onboarding', requireAuth, asyncHandler(authController.completeOnboarding));
