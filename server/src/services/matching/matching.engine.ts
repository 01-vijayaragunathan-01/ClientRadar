// ─── Matching engine ──────────────────────────────────────────────────────────
// The single place a match score is computed. Pure arithmetic over pure inputs:
// no database access, no network, no language model. Given the same profile,
// business and market context it returns the same score every time, which is
// what makes the number defensible to the provider and testable by us.
//
//   Industry fit      25%
//   Service gap fit   25%
//   Location fit      15%
//   Budget fit        15%
//   Opportunity size  10%
//   Freshness         10%
//
// Competition is computed and stored but applied as a bounded adjustment rather
// than a seventh weight, so adding it could not silently rescale the six
// factors that were already agreed.

import { CATEGORY_BY_ID } from '../../constants/categories';
import type { GapDefinition } from '../../constants/gaps';
import type { PresenceReport } from '../analysis/presence.service';
import type { DiscoveredBusiness } from '../discovery/types';

export const WEIGHTS = {
  industryFit: 0.25,
  serviceGapFit: 0.25,
  locationFit: 0.15,
  budgetFit: 0.15,
  opportunitySize: 0.1,
  freshness: 0.1,
} as const;

/** Most a low-competition business can gain, or a crowded one lose. */
export const COMPETITION_SWING = 6;

export interface ProviderContext {
  services: string[];
  targetIndustries: string[];
  latitude: number | null;
  longitude: number | null;
  radiusKm: number;
  budgetMin: number;
  budgetMax: number;
}

export interface MarketContext {
  /** Businesses of this category found in the same search. */
  totalInArea: number;
  /** How many of those already have a website — a proxy for how contested the
   *  category is locally. */
  withWebsiteInArea: number;
}

export interface MatchResult {
  score: number;
  industryFit: number;
  serviceGapFit: number;
  locationFit: number;
  budgetFit: number;
  opportunitySize: number;
  freshness: number;
  competition: number;
  competitionLevel: 'low' | 'medium' | 'high';
  distanceKm: number;
  matchedServices: string[];
  detectedNeeds: string[];
  reasons: string[];
}

const clamp = (value: number, min = 0, max = 100): number => {
  // Guards against NaN reaching the score: any non-finite input collapses to
  // the floor rather than poisoning the weighted sum.
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
};

const round1 = (value: number): number => Math.round(value * 10) / 10;

/** Great-circle distance in kilometres. */
export function haversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function scoreIndustryFit(business: DiscoveredBusiness, provider: ProviderContext): number {
  // A provider who has not named any industries is not penalised — they simply
  // get a neutral score rather than a zero that would sink every result.
  if (provider.targetIndustries.length === 0) return 60;
  return provider.targetIndustries.includes(business.category) ? 100 : 25;
}

function scoreServiceGapFit(
  gaps: GapDefinition[],
  provider: ProviderContext
): { score: number; matchedServices: string[]; matchedGaps: GapDefinition[] } {
  if (gaps.length === 0) return { score: 0, matchedServices: [], matchedGaps: [] };

  const providerServices = new Set(provider.services);

  const matchedGaps = gaps.filter((gap) => gap.services.some((s) => providerServices.has(s)));

  if (matchedGaps.length === 0) {
    // The business has gaps, but none this provider sells against.
    return { score: 0, matchedServices: [], matchedGaps: [] };
  }

  const matchedServices = [
    ...new Set(matchedGaps.flatMap((gap) => gap.services.filter((s) => providerServices.has(s)))),
  ];

  // Weight-based rather than count-based: closing one high-value gap beats
  // closing three trivial ones.
  const matchedWeight = matchedGaps.reduce((sum, gap) => sum + gap.weight, 0);

  // Saturates at 18 weight so a business with many gaps cannot run away with
  // the factor; two strong gaps already reach most of the range.
  return {
    score: clamp((matchedWeight / 18) * 100),
    matchedServices,
    matchedGaps,
  };
}

function scoreLocationFit(
  distanceKm: number,
  provider: ProviderContext
): number {
  if (provider.latitude === null || provider.longitude === null) return 60;
  if (provider.radiusKm <= 0) return 100; // Remote-friendly provider.

  if (distanceKm <= provider.radiusKm) {
    // Inside the radius, closer is better but never punishing: the far edge of
    // an accepted radius still scores 70.
    return clamp(100 - (distanceKm / provider.radiusKm) * 30);
  }

  // Outside the radius the score decays rather than dropping to zero, because
  // a good match 2 km past an arbitrary line is still worth seeing.
  const overshoot = distanceKm - provider.radiusKm;
  return clamp(70 - overshoot * 4, 0, 70);
}

function scoreBudgetFit(business: DiscoveredBusiness, provider: ProviderContext): number {
  const category = CATEGORY_BY_ID.get(business.category);
  const estimate = category?.typicalProjectValue ?? 30000;

  if (provider.budgetMin <= 0 && provider.budgetMax <= 0) return 60;

  const min = provider.budgetMin;
  const max = provider.budgetMax > 0 ? provider.budgetMax : Number.MAX_SAFE_INTEGER;

  // Boundaries count as a full match: a project estimated at exactly the
  // provider's minimum or maximum is inside their stated range.
  if (estimate >= min && estimate <= max) return 100;

  const distance = estimate < min ? min - estimate : estimate - max;
  const span = Math.max(max === Number.MAX_SAFE_INTEGER ? min : max - min, 1);

  return clamp(100 - (distance / span) * 100);
}

function scoreOpportunitySize(
  business: DiscoveredBusiness,
  presence: PresenceReport
): number {
  // Map data carries no review counts, so establishment is inferred from how
  // much someone bothered to record: a mapped building with hours, cuisine and
  // a brand is a real going concern; a bare point may not be.
  let score = 35;

  score += presence.detailScore * 35;
  if (business.externalId.includes('way/')) score += 10; // Mapped as a building.
  if (business.brand) score += 8;
  if (business.openingHours) score += 7;
  if (business.phone) score += 5;

  return clamp(score);
}

function scoreFreshness(business: DiscoveredBusiness): number {
  if (!business.sourceUpdatedAt) return 50;

  const ageDays =
    (Date.now() - business.sourceUpdatedAt.getTime()) / (1000 * 60 * 60 * 24);

  if (!Number.isFinite(ageDays) || ageDays < 0) return 50;
  if (ageDays <= 30) return 100;
  if (ageDays >= 365 * 3) return 20;

  // Linear decay between one month and three years old.
  return clamp(100 - ((ageDays - 30) / (365 * 3 - 30)) * 80, 20, 100);
}

function scoreCompetition(market: MarketContext): {
  score: number;
  level: 'low' | 'medium' | 'high';
} {
  if (market.totalInArea <= 0) return { score: 50, level: 'medium' };

  // Share of local businesses already online. A high share means providers are
  // already working this category here.
  const saturation = market.withWebsiteInArea / market.totalInArea;
  const score = clamp((1 - saturation) * 100);

  const level = saturation < 0.2 ? 'low' : saturation < 0.5 ? 'medium' : 'high';
  return { score, level };
}

export function calculateMatch(
  business: DiscoveredBusiness,
  presence: PresenceReport,
  provider: ProviderContext,
  market: MarketContext
): MatchResult {
  // A creator has no coordinates, so there is no distance to measure. Both
  // sides must have a position before this means anything.
  const locatable =
    provider.latitude !== null &&
    provider.longitude !== null &&
    business.latitude !== null &&
    business.longitude !== null;

  const distanceKm = locatable
    ? haversineKm(provider.latitude!, provider.longitude!, business.latitude!, business.longitude!)
    : 0;

  const industryFit = scoreIndustryFit(business, provider);
  const gapFit = scoreServiceGapFit(presence.gaps, provider);
  // Remote-by-nature work is neither near nor far: scoring it as a distance of
  // zero would hand every creator a perfect location score they have not
  // earned, and scoring it as unreachable would bury them all.
  const locationFit = locatable ? scoreLocationFit(distanceKm, provider) : 70;
  const budgetFit = scoreBudgetFit(business, provider);
  const opportunitySize = scoreOpportunitySize(business, presence);
  const freshness = scoreFreshness(business);
  const competition = scoreCompetition(market);

  const weighted =
    industryFit * WEIGHTS.industryFit +
    gapFit.score * WEIGHTS.serviceGapFit +
    locationFit * WEIGHTS.locationFit +
    budgetFit * WEIGHTS.budgetFit +
    opportunitySize * WEIGHTS.opportunitySize +
    freshness * WEIGHTS.freshness;

  // Competition nudges the result within a fixed band, centred on 50 so an
  // average market neither helps nor hurts.
  const adjustment = ((competition.score - 50) / 50) * COMPETITION_SWING;

  const score = clamp(round1(weighted + adjustment));

  const reasons = buildReasons(business, presence, gapFit.matchedGaps, {
    industryFit,
    locationFit,
    distanceKm,
    budgetFit,
    freshness,
    competitionLevel: competition.level,
    radiusKm: provider.radiusKm,
  });

  return {
    score,
    industryFit: round1(industryFit),
    serviceGapFit: round1(gapFit.score),
    locationFit: round1(locationFit),
    budgetFit: round1(budgetFit),
    opportunitySize: round1(opportunitySize),
    freshness: round1(freshness),
    competition: round1(competition.score),
    competitionLevel: competition.level,
    distanceKm: round1(distanceKm),
    matchedServices: gapFit.matchedServices,
    detectedNeeds: gapFit.matchedGaps.map((gap) => gap.id),
    reasons,
  };
}

function buildReasons(
  business: DiscoveredBusiness,
  presence: PresenceReport,
  matchedGaps: GapDefinition[],
  ctx: {
    industryFit: number;
    locationFit: number;
    distanceKm: number;
    budgetFit: number;
    freshness: number;
    competitionLevel: string;
    radiusKm: number;
  }
): string[] {
  const reasons: string[] = [];

  if (ctx.industryFit >= 100) {
    reasons.push(`${business.categoryLabel} is one of your target industries.`);
  }

  // Lead with the gaps this provider can actually sell against.
  for (const gap of matchedGaps.slice(0, 4)) {
    reasons.push(`${gap.label}.`);
  }

  if (ctx.distanceKm > 0) {
    reasons.push(
      ctx.distanceKm <= ctx.radiusKm || ctx.radiusKm <= 0
        ? `${ctx.distanceKm.toFixed(1)} km away, inside your service area.`
        : `${ctx.distanceKm.toFixed(1)} km away, just outside your ${ctx.radiusKm} km radius.`
    );
  }

  if (presence.signals.phone === 'detected' && business.phone) {
    reasons.push('A phone number is published, so there is a direct way to make contact.');
  }

  if (ctx.freshness >= 100) {
    reasons.push('Listing was updated within the last month.');
  }

  if (ctx.competitionLevel === 'low') {
    reasons.push('Few businesses in this category are online locally — low competition.');
  }

  return reasons;
}
