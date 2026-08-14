// ─── Niches controller ────────────────────────────────────────────────────────

import type { Request, Response } from 'express';
import { z } from 'zod';
import { sendSuccess } from '../utils/http';
import { unauthenticated } from '../utils/errors';
import {
  activateNiche,
  createNiche,
  deleteNiche,
  listNiches,
} from '../services/niches.service';
import { parsedProfileSchema, parseProviderDescription } from '../services/ai/ai.service';

function requireUserId(req: Request): string {
  const userId = req.auth?.userId;
  if (!userId) throw unauthenticated();
  return userId;
}

const createSchema = z.object({
  name: z.string().trim().min(2, 'Give this line of work a name').max(60),
  description: z.string().trim().min(20, 'Describe it in a little more detail').max(4000),
  /** Optional: when omitted the description is parsed server-side. */
  profile: parsedProfileSchema.optional(),
});

export async function list(req: Request, res: Response): Promise<void> {
  sendSuccess(res, { niches: await listNiches(requireUserId(req)) });
}

export async function create(req: Request, res: Response): Promise<void> {
  const userId = requireUserId(req);
  const input = createSchema.parse(req.body);

  // If the client already showed the provider a parsed profile and they
  // confirmed it, use exactly that. Otherwise parse now.
  const profile = input.profile ?? (await parseProviderDescription(input.description)).profile;

  const niche = await createNiche(userId, {
    name: input.name,
    description: input.description,
    profile,
  });

  sendSuccess(res, { niche }, 201);
}

export async function activate(req: Request, res: Response): Promise<void> {
  const niche = await activateNiche(requireUserId(req), req.params.id);
  sendSuccess(res, { niche });
}

export async function remove(req: Request, res: Response): Promise<void> {
  await deleteNiche(requireUserId(req), req.params.id);
  sendSuccess(res, { deleted: true });
}
