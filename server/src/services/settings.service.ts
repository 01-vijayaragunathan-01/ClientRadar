// ─── Runtime settings ─────────────────────────────────────────────────────────
// Configuration that has to change without a redeploy. The AI model is the
// motivating case: OpenRouter withdraws free models without notice, and waiting
// on a deploy to swap one is an outage.
//
// Values are cached in memory because they are read on every AI call, and the
// cache is cleared on write so a change takes effect immediately.

import { prisma } from '../lib/prisma';
import { env } from '../config/env';

export const SETTING_KEYS = {
  aiModel: 'ai.model',
  aiModelFallbacks: 'ai.model_fallbacks',
} as const;

let cache: Map<string, string> | null = null;

async function load(): Promise<Map<string, string>> {
  if (cache) return cache;

  const rows = await prisma.appSetting.findMany();
  cache = new Map(rows.map((row) => [row.key, row.value]));
  return cache;
}

export function invalidateSettingsCache(): void {
  cache = null;
}

/** A stored value if present, otherwise the environment default. */
export async function getSetting(key: string, fallback: string): Promise<string> {
  const settings = await load();
  const value = settings.get(key);
  return value && value.trim().length > 0 ? value.trim() : fallback;
}

export async function setSetting(key: string, value: string, updatedBy: string): Promise<void> {
  await prisma.appSetting.upsert({
    where: { key },
    create: { key, value, updatedBy },
    update: { value, updatedBy },
  });
  invalidateSettingsCache();
}

/**
 * The ordered list of models to try. Database first, environment as the
 * starting point — so a fresh install works with no configuration at all, and
 * an operator can override it from the admin screen later.
 */
export async function getModelChain(): Promise<string[]> {
  const primary = await getSetting(SETTING_KEYS.aiModel, env.AI_MODEL);
  const fallbacks = await getSetting(SETTING_KEYS.aiModelFallbacks, env.AI_MODEL_FALLBACKS);

  return [primary, ...fallbacks.split(',').map((m) => m.trim())]
    .filter(Boolean)
    .filter((model, i, all) => all.indexOf(model) === i);
}
