// ─── Niches service ───────────────────────────────────────────────────────────
// A provider can run several lines of work at once. Each niche carries its own
// services, target industries and budget, and each is searched and
// de-duplicated independently, so adding "video editing" later never disturbs
// the leads already gathered for "web development".

import { prisma } from '../lib/prisma';
import { AppError, notFound } from '../utils/errors';
import type { ParsedProfile } from './ai/ai.service';

export interface NicheDto {
  id: string;
  name: string;
  description: string;
  professionalType: string;
  services: string[];
  targetIndustries: string[];
  budgetMin: number;
  budgetMax: number;
  city: string;
  radiusKm: number;
  isActive: boolean;
  leadCount: number;
  createdAt: string;
}

function parseList(json: string): string[] {
  try {
    const value = JSON.parse(json);
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

type NicheRow = Awaited<ReturnType<typeof prisma.providerNiche.findFirstOrThrow>>;

function toDto(niche: NicheRow, leadCount = 0): NicheDto {
  return {
    id: niche.id,
    name: niche.name,
    description: niche.description,
    professionalType: niche.professionalType,
    services: parseList(niche.services),
    targetIndustries: parseList(niche.targetIndustries),
    budgetMin: niche.budgetMin,
    budgetMax: niche.budgetMax,
    city: niche.city,
    radiusKm: niche.radiusKm,
    isActive: niche.isActive,
    leadCount,
    createdAt: niche.createdAt.toISOString(),
  };
}

export async function listNiches(userId: string): Promise<NicheDto[]> {
  const niches = await prisma.providerNiche.findMany({
    where: { userId },
    orderBy: [{ isActive: 'desc' }, { createdAt: 'asc' }],
  });

  const counts = await prisma.lead.groupBy({
    by: ['nicheId'],
    where: { userId },
    _count: { _all: true },
  });

  const countByNiche = new Map(counts.map((c) => [c.nicheId, c._count._all]));

  return niches.map((niche) => toDto(niche, countByNiche.get(niche.id) ?? 0));
}

/** The niche a search uses when none is named. */
export async function getActiveNiche(userId: string): Promise<NicheRow | null> {
  const active = await prisma.providerNiche.findFirst({ where: { userId, isActive: true } });
  if (active) return active;

  // Falling back to the oldest niche keeps searching possible even if the
  // active flag was somehow cleared.
  return prisma.providerNiche.findFirst({ where: { userId }, orderBy: { createdAt: 'asc' } });
}

/**
 * Returns a usable niche, creating one from the provider's older single-profile
 * record if they have not made a niche yet.
 *
 * Niches were introduced after people were already using the app, so accounts
 * exist with a filled-in ProviderProfile, real leads, and no niche at all.
 * Without this they are told to "add a line of work first" despite having
 * clearly already described their work, which is both wrong and unfixable from
 * the UI. Migrating on read is invisible and happens exactly once.
 */
export async function ensureNiche(userId: string): Promise<NicheRow | null> {
  const existing = await getActiveNiche(userId);
  if (existing) return existing;

  const profile = await prisma.providerProfile.findUnique({ where: { userId } });
  if (!profile) return null;

  const services = parseList(profile.services);
  if (services.length === 0) return null;

  return prisma.providerNiche.create({
    data: {
      userId,
      name: profile.professionalType?.trim() || 'My services',
      description: profile.description,
      professionalType: profile.professionalType,
      services: profile.services,
      targetIndustries: profile.targetIndustries,
      budgetMin: profile.budgetMin,
      budgetMax: profile.budgetMax,
      city: profile.city,
      radiusKm: profile.radiusKm,
      isActive: true,
    },
  });
}

export async function createNiche(
  userId: string,
  input: { name: string; description: string; profile: ParsedProfile }
): Promise<NicheDto> {
  const existing = await prisma.providerNiche.count({ where: { userId } });

  if (existing >= 10) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'You can keep up to 10 lines of work. Delete one before adding another.'
    );
  }

  const niche = await prisma.$transaction(async (tx) => {
    // A newly added niche becomes the active one, since the provider is
    // almost certainly about to search with it.
    await tx.providerNiche.updateMany({ where: { userId }, data: { isActive: false } });

    return tx.providerNiche.create({
      data: {
        userId,
        name: input.name,
        description: input.description,
        professionalType: input.profile.professionalType,
        services: JSON.stringify(input.profile.services),
        targetIndustries: JSON.stringify(input.profile.targetIndustries),
        budgetMin: Math.round(input.profile.budget.min),
        budgetMax: Math.round(input.profile.budget.max),
        city: input.profile.location.city,
        radiusKm: Math.round(input.profile.location.radiusKm),
        isActive: true,
      },
    });
  });

  return toDto(niche);
}

export async function activateNiche(userId: string, nicheId: string): Promise<NicheDto> {
  const niche = await prisma.providerNiche.findFirst({ where: { id: nicheId, userId } });
  if (!niche) throw notFound('That line of work does not exist on your account.');

  const updated = await prisma.$transaction(async (tx) => {
    await tx.providerNiche.updateMany({ where: { userId }, data: { isActive: false } });
    return tx.providerNiche.update({ where: { id: nicheId }, data: { isActive: true } });
  });

  return toDto(updated);
}

export async function deleteNiche(userId: string, nicheId: string): Promise<void> {
  const niche = await prisma.providerNiche.findFirst({ where: { id: nicheId, userId } });
  if (!niche) throw notFound('That line of work does not exist on your account.');

  await prisma.providerNiche.delete({ where: { id: nicheId } });

  // Leaving nobody active would make the next search fail with a confusing
  // error, so promote whichever niche remains.
  if (niche.isActive) {
    const next = await prisma.providerNiche.findFirst({
      where: { userId },
      orderBy: { createdAt: 'asc' },
    });
    if (next) {
      await prisma.providerNiche.update({ where: { id: next.id }, data: { isActive: true } });
    }
  }
}
