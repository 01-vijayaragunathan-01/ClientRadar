// ─── AI controller ────────────────────────────────────────────────────────────

import type { Request, Response } from 'express';
import { sendSuccess } from '../utils/http';
import { unauthenticated } from '../utils/errors';
import { parseProviderDescription } from '../services/ai/ai.service';
import { parseProfileSchema } from '../validators/leads.validators';
import { prisma } from '../lib/prisma';
import { env } from '../config/env';

/**
 * Extracts structured fields from a free-text description. The result is
 * returned for confirmation and is NOT written to the profile — the provider
 * reviews and saves it themselves, so a model mistake can never silently
 * change what they get matched against.
 */
export async function parseProfile(req: Request, res: Response): Promise<void> {
  const userId = req.auth?.userId;
  if (!userId) throw unauthenticated();

  const { description } = parseProfileSchema.parse(req.body);
  const result = await parseProviderDescription(description);

  sendSuccess(res, {
    profile: result.profile,
    source: result.source,
    model: result.model ?? null,
    warning: result.warning ?? null,
    aiConfigured: env.aiEnabled,
  });
}

/** The provider's saved targeting profile, or null if they have not set one. */
export async function getProfile(req: Request, res: Response): Promise<void> {
  const userId = req.auth?.userId;
  if (!userId) throw unauthenticated();

  const saved = await prisma.providerProfile.findUnique({ where: { userId } });

  if (!saved) {
    sendSuccess(res, { profile: null });
    return;
  }

  const services = JSON.parse(saved.services) as string[];

  sendSuccess(res, {
    profile: {
      professionalType: saved.professionalType,
      description: saved.description,
      services,
      targetIndustries: JSON.parse(saved.targetIndustries) as string[],
      city: saved.city,
      radiusKm: saved.radiusKm,
      budgetMin: saved.budgetMin,
      budgetMax: saved.budgetMax,
      // Discovery scores every business against the provider's services, so an
      // empty list means nothing can ever match. The UI uses this to prompt.
      isReady: services.length > 0,
    },
  });
}

/** Persists the fields the provider confirmed. */
export async function saveProfile(req: Request, res: Response): Promise<void> {
  const userId = req.auth?.userId;
  if (!userId) throw unauthenticated();

  const { profile } = req.body as { profile?: unknown };
  const parsed = (await import('../services/ai/ai.service')).parsedProfileSchema.parse(profile);

  const data = {
    professionalType: parsed.professionalType,
    description: typeof req.body.description === 'string' ? req.body.description : '',
    services: JSON.stringify(parsed.services),
    targetIndustries: JSON.stringify(parsed.targetIndustries),
    city: parsed.location.city,
    radiusKm: Math.round(parsed.location.radiusKm),
    budgetMin: Math.round(parsed.budget.min),
    budgetMax: Math.round(parsed.budget.max),
  };

  const saved = await prisma.providerProfile.upsert({
    where: { userId },
    create: { userId, ...data },
    update: data,
  });

  // Discovery matches against niches, not this record. Writing only the profile
  // left new accounts describing their work and then being told to "add a line
  // of work first", with no way out of the loop from the UI.
  const activeNiche = await prisma.providerNiche.findFirst({ where: { userId, isActive: true } });

  const nicheData = {
    name: parsed.professionalType?.trim() || 'My services',
    description: data.description,
    professionalType: parsed.professionalType,
    services: data.services,
    targetIndustries: data.targetIndustries,
    budgetMin: data.budgetMin,
    budgetMax: data.budgetMax,
    city: data.city,
    radiusKm: data.radiusKm,
  };

  if (activeNiche) {
    await prisma.providerNiche.update({ where: { id: activeNiche.id }, data: nicheData });
  } else {
    await prisma.providerNiche.create({ data: { userId, ...nicheData, isActive: true } });
  }

  sendSuccess(res, {
    profile: {
      professionalType: saved.professionalType,
      services: JSON.parse(saved.services) as string[],
      targetIndustries: JSON.parse(saved.targetIndustries) as string[],
      city: saved.city,
      radiusKm: saved.radiusKm,
      budgetMin: saved.budgetMin,
      budgetMax: saved.budgetMax,
    },
  });
}
