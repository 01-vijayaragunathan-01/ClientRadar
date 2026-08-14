// ─── Admin routes ─────────────────────────────────────────────────────────────

import { Router } from 'express';
import * as adminController from '../controllers/admin.controller';
import { requireAuth } from '../middleware/requireAuth';
import { requireAdmin } from '../middleware/requireAdmin';
import { asyncHandler } from '../utils/http';

export const adminRouter = Router();

// Order matters: authenticate first so requireAdmin has a verified email to
// check, rather than one taken from an unverified request body.
adminRouter.use(requireAuth, requireAdmin);

adminRouter.get('/overview', asyncHandler(adminController.overview));
adminRouter.get('/users', asyncHandler(adminController.users));
adminRouter.get('/ai', asyncHandler(adminController.aiSettings));
adminRouter.put('/ai', asyncHandler(adminController.updateAiSettings));
adminRouter.post('/ai/test', asyncHandler(adminController.testModel));
