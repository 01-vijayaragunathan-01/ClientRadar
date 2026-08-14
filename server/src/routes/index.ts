// ─── API router ───────────────────────────────────────────────────────────────

import { Router } from 'express';
import { authRouter } from './auth.routes';
import { adminRouter } from './admin.routes';
import { aiRouter, leadsRouter, nichesRouter, profileRouter } from './leads.routes';
import { sendSuccess } from '../utils/http';
import { env } from '../config/env';

export const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  sendSuccess(res, {
    status: 'ok',
    timestamp: new Date().toISOString(),
    aiConfigured: env.aiEnabled,
    aiModel: env.aiEnabled ? env.AI_MODEL : null,
    businessDataProvider: env.BUSINESS_DATA_PROVIDER,
  });
});

apiRouter.use('/auth', authRouter);
apiRouter.use('/leads', leadsRouter);
apiRouter.use('/ai', aiRouter);
apiRouter.use('/profile', profileRouter);
apiRouter.use('/niches', nichesRouter);
apiRouter.use('/admin', adminRouter);
