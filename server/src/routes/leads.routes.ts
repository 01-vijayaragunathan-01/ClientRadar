// ─── Lead and AI routes ───────────────────────────────────────────────────────

import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import * as leadsController from '../controllers/leads.controller';
import * as aiController from '../controllers/ai.controller';
import * as nichesController from '../controllers/niches.controller';
import { requireAuth } from '../middleware/requireAuth';
import { asyncHandler, sendSuccess, sendError } from '../utils/http';
import { BUSINESS_CATEGORIES } from '../constants/categories';
import { CREATOR_CATEGORIES } from '../constants/creators';
import { rankedCategoriesFor } from '../services/audience.service';
import { prisma } from '../lib/prisma';
import { env } from '../config/env';

export const leadsRouter = Router();

// Discovery reaches out to donated public map infrastructure and writes a row
// per result, so it gets a much tighter budget than ordinary reads.
const discoveryLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  limit: env.isTest ? 0 : 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => env.isTest,
  handler: (_req, res) => {
    sendError(
      res,
      429,
      'RATE_LIMITED',
      'You have run several searches in a row. Give the map service a minute, then try again.'
    );
  },
});

leadsRouter.get('/categories', (_req, res) => {
  sendSuccess(res, {
    categories: BUSINESS_CATEGORIES.map(({ id, label }) => ({ id, label, kind: 'place' })),
    creatorCategories: CREATOR_CATEGORIES.map(({ id, label }) => ({ id, label, kind: 'creator' })),
    creatorSearchEnabled: env.youtubeEnabled,
  });
});

leadsRouter.use(requireAuth);

/**
 * Client types ordered by how well they suit the caller's active line of work,
 * so a video editor is offered creator niches first and a craft maker is
 * offered retail. Free text is still accepted by /discover, so this is a
 * shortcut rather than a limit.
 */
leadsRouter.get(
  '/audiences',
  asyncHandler(async (req, res) => {
    const userId = req.auth!.userId;

    const niche = req.query.nicheId
      ? await prisma.providerNiche.findFirst({
          where: { id: String(req.query.nicheId), userId },
        })
      : await prisma.providerNiche.findFirst({ where: { userId, isActive: true } });

    let services: string[] = [];
    try {
      services = niche ? (JSON.parse(niche.services) as string[]) : [];
    } catch {
      services = [];
    }

    sendSuccess(res, {
      audiences: rankedCategoriesFor(services),
      creatorSearchEnabled: env.youtubeEnabled,
      nicheName: niche?.name ?? null,
    });
  })
);

leadsRouter.post('/discover', discoveryLimiter, asyncHandler(leadsController.discover));
leadsRouter.get('/', asyncHandler(leadsController.list));
leadsRouter.get('/:id', asyncHandler(leadsController.detail));
leadsRouter.patch('/:id/status', asyncHandler(leadsController.updateStatus));

export const aiRouter = Router();

aiRouter.use(requireAuth);
aiRouter.post('/parse-provider-profile', asyncHandler(aiController.parseProfile));
aiRouter.post('/save-provider-profile', asyncHandler(aiController.saveProfile));

export const nichesRouter = Router();

nichesRouter.use(requireAuth);
nichesRouter.get('/', asyncHandler(nichesController.list));
nichesRouter.post('/', asyncHandler(nichesController.create));
nichesRouter.post('/:id/activate', asyncHandler(nichesController.activate));
nichesRouter.delete('/:id', asyncHandler(nichesController.remove));

export const profileRouter = Router();

profileRouter.use(requireAuth);
profileRouter.get('/', asyncHandler(aiController.getProfile));
