// ─── Admin controller ─────────────────────────────────────────────────────────
// Everything here sits behind requireAuth + requireAdmin.

import type { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { env } from '../config/env';
import { sendSuccess } from '../utils/http';
import { AppError } from '../utils/errors';
import {
  SETTING_KEYS,
  getModelChain,
  getSetting,
  setSetting,
} from '../services/settings.service';

const OPENROUTER_MODELS_URL = 'https://openrouter.ai/api/v1/models';

/** Platform totals for the admin overview. */
export async function overview(_req: Request, res: Response): Promise<void> {
  const [users, niches, leads, businesses, audited, withSite] = await Promise.all([
    prisma.user.count(),
    prisma.providerNiche.count(),
    prisma.lead.count(),
    prisma.business.count(),
    prisma.business.count({ where: { websiteStatus: { not: null } } }),
    prisma.business.count({ where: { website: { not: null } } }),
  ]);

  const byStatus = await prisma.lead.groupBy({ by: ['status'], _count: { _all: true } });

  sendSuccess(res, {
    stats: {
      users,
      niches,
      leads,
      businesses,
      businessesWithWebsite: withSite,
      websitesAudited: audited,
      leadsByStatus: Object.fromEntries(byStatus.map((r) => [r.status, r._count._all])),
    },
    ai: {
      configured: env.aiEnabled,
      modelChain: await getModelChain(),
    },
  });
}

/** Accounts and their activity. Never returns a password hash. */
export async function users(_req: Request, res: Response): Promise<void> {
  const rows = await prisma.user.findMany({
    orderBy: { createdAt: 'desc' },
    take: 200,
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      professionalType: true,
      hasCompletedOnboarding: true,
      createdAt: true,
      _count: { select: { leads: true, niches: true } },
    },
  });

  sendSuccess(res, {
    users: rows.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      professionalType: u.professionalType,
      hasCompletedOnboarding: u.hasCompletedOnboarding,
      createdAt: u.createdAt.toISOString(),
      leadCount: u._count.leads,
      nicheCount: u._count.niches,
      isAdmin: env.adminEmails.includes(u.email.toLowerCase()),
    })),
  });
}

/** Current model settings plus the free models OpenRouter offers right now. */
export async function aiSettings(_req: Request, res: Response): Promise<void> {
  let available: { id: string; contextLength: number }[] = [];
  let catalogueError: string | null = null;

  try {
    const response = await fetch(OPENROUTER_MODELS_URL, { signal: AbortSignal.timeout(12000) });
    const body = (await response.json()) as {
      data?: { id: string; context_length?: number; pricing?: { prompt?: string; completion?: string } }[];
    };

    available = (body.data ?? [])
      .filter(
        (m) =>
          m.id.endsWith(':free') &&
          Number(m.pricing?.prompt ?? 0) === 0 &&
          Number(m.pricing?.completion ?? 0) === 0
      )
      .map((m) => ({ id: m.id, contextLength: m.context_length ?? 0 }))
      .sort((a, b) => b.contextLength - a.contextLength);
  } catch (error) {
    // The catalogue is a convenience. Losing it must not stop an operator
    // typing a model id in by hand.
    catalogueError = error instanceof Error ? error.message : 'Could not reach OpenRouter';
  }

  sendSuccess(res, {
    configured: env.aiEnabled,
    model: await getSetting(SETTING_KEYS.aiModel, env.AI_MODEL),
    fallbacks: await getSetting(SETTING_KEYS.aiModelFallbacks, env.AI_MODEL_FALLBACKS),
    modelChain: await getModelChain(),
    freeModels: available,
    catalogueError,
  });
}

const updateAiSchema = z.object({
  model: z.string().trim().min(3, 'Enter a model id').max(120),
  fallbacks: z.string().trim().max(400).optional(),
});

export async function updateAiSettings(req: Request, res: Response): Promise<void> {
  const input = updateAiSchema.parse(req.body);
  const actor = req.auth?.email ?? 'unknown';

  await setSetting(SETTING_KEYS.aiModel, input.model, actor);
  if (input.fallbacks !== undefined) {
    await setSetting(SETTING_KEYS.aiModelFallbacks, input.fallbacks, actor);
  }

  sendSuccess(res, { model: input.model, modelChain: await getModelChain() });
}

/** Sends one real prompt so an operator can confirm a model works before relying on it. */
export async function testModel(req: Request, res: Response): Promise<void> {
  if (!env.aiEnabled) {
    throw new AppError(400, 'VALIDATION_ERROR', 'No OpenRouter API key is configured.');
  }

  const model = z.string().trim().min(3).parse(req.body?.model);
  const started = Date.now();

  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.OPENROUTER_API_KEY}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': env.FRONTEND_URL,
      'X-Title': 'ClientRadar',
    },
    body: JSON.stringify({
      model,
      temperature: 0,
      max_tokens: 60,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: 'Reply ONLY with JSON: {"ok":true}' },
        { role: 'user', content: 'ping' },
      ],
    }),
    signal: AbortSignal.timeout(25000),
  });

  const body = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
    error?: { message?: string };
  };

  const content = body.choices?.[0]?.message?.content ?? '';

  sendSuccess(res, {
    model,
    ok: response.ok && content.length > 0,
    latencyMs: Date.now() - started,
    reply: content.slice(0, 200),
    error: body.error?.message ?? null,
  });
}
