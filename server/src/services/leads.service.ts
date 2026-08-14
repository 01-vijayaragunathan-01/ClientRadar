// ─── Leads service ────────────────────────────────────────────────────────────
// Orchestrates one discovery run:
//
//   resolve area → fetch businesses → analyse presence → score → persist
//
// The de-duplication rule the product depends on lives here: a business already
// saved as a lead for this provider is filtered out before scoring, and the
// unique index on (userId, businessId) backs that up at the database level, so
// two concurrent runs cannot both insert the same pair.

import type { ProviderNiche } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { AppError } from '../utils/errors';
import { CREATOR_BY_ID } from '../constants/creators';
import { GAP_BY_ID } from '../constants/gaps';
import { OpenStreetMapProvider } from './discovery/openstreetmap.provider';
import { YouTubeCreatorProvider } from './discovery/youtube.provider';
import type { DiscoveredBusiness, GeoArea } from './discovery/types';
import { analysePresence } from './analysis/presence.service';
import { auditWebsites, WEBSITE_ISSUES, type WebsiteAudit } from './analysis/websiteAudit.service';
import { buildContactChannels, hasDirectContact } from './analysis/contactChannels';
import { ensureNiche } from './niches.service';
import { resolveAudience } from './audience.service';
import { calculateMatch, type MarketContext, type ProviderContext } from './matching/matching.engine';

const provider = new OpenStreetMapProvider();
const creatorProvider = new YouTubeCreatorProvider();

/** Ceiling on how much website weaknesses can lift a score. */
const WEBSITE_WEAKNESS_MAX_BONUS = 12;

/** Area lookups are stable and rate limited upstream, so they are memoised. */
const areaCache = new Map<string, { geo: GeoArea; at: number }>();
const AREA_CACHE_MS = 1000 * 60 * 60 * 24;

export interface DiscoverInput {
  userId: string;
  area: string;
  category: string;
  count: number;
  region: 'india' | 'international';
  /** Which line of work to search for. Defaults to the active niche. */
  nicheId?: string;
}

export interface DiscoverySummary {
  requested: number;
  /** Businesses returned by the upstream provider. */
  scanned: number;
  /** Excluded because this provider has already seen them. */
  alreadySeen: number;
  /** Excluded because nothing this provider sells applied. */
  noMatchingService: number;
  created: number;
  area: string;
  category: string;
  competitionLevel: string;
}

export interface DiscoveryResult {
  summary: DiscoverySummary;
  /** Exactly the leads this run created, highest score first. */
  leads: LeadDto[];
}

function parseList(json: string): string[] {
  try {
    const value = JSON.parse(json);
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    // Stored JSON should always be valid, but a bad row must not take out a
    // whole discovery run.
    return [];
  }
}

async function resolveArea(area: string, region: 'india' | 'international'): Promise<GeoArea> {
  // Many Indian place names collide with places elsewhere — "Salem" is in both
  // Tamil Nadu and Oregon — so the India setting disambiguates the query
  // instead of hoping the geocoder guesses right.
  const query =
    region === 'india' && !/india/i.test(area) ? `${area.trim()}, India` : area.trim();

  const key = `${region}:${query.toLowerCase()}`;
  const cached = areaCache.get(key);

  if (cached && Date.now() - cached.at < AREA_CACHE_MS) return cached.geo;

  const geo = await provider.resolveArea(query);
  if (!geo) {
    throw new AppError(
      404,
      'NOT_FOUND',
      `We could not find "${area}" on the map. Try a city or neighbourhood name, e.g. "Madurai" or "T. Nagar, Chennai".`
    );
  }

  areaCache.set(key, { geo, at: Date.now() });
  return geo;
}

function toProviderContext(niche: ProviderNiche, geo: GeoArea): ProviderContext {
  return {
    services: parseList(niche.services),
    targetIndustries: parseList(niche.targetIndustries),
    // The searched area is the reference point for distance. A provider based
    // in Chennai searching Madurai wants distances relative to Madurai, not a
    // 400 km penalty on every result.
    latitude: geo.latitude,
    longitude: geo.longitude,
    radiusKm: niche.radiusKm,
    budgetMin: niche.budgetMin,
    budgetMax: niche.budgetMax,
  };
}

/** Persists (or refreshes) the cached business row and returns its id. */
async function upsertBusiness(
  business: DiscoveredBusiness,
  audit?: WebsiteAudit
): Promise<string> {
  const data = {
    ...(audit
      ? {
          websiteStatus: audit.status,
          websiteIssues: JSON.stringify(audit.issues.map((i) => i.id)),
          websiteCheckedAt: new Date(),
          siteEmails: JSON.stringify(audit.emails),
          sitePhones: JSON.stringify(audit.phones),
          contactPage: audit.contactPage,
          siteSocials: JSON.stringify(audit.socials),
        }
      : {}),
    source: business.source,
    name: business.name,
    category: business.category,
    categoryLabel: business.categoryLabel,
    address: business.address,
    city: business.city,
    area: business.area,
    latitude: business.latitude,
    longitude: business.longitude,
    country: business.country,
    countryCode: business.countryCode,
    currency: business.currency,
    phone: business.phone,
    email: business.email,
    website: business.website,
    operator: business.operator,
    facebook: business.facebook,
    instagram: business.instagram,
    openingHours: business.openingHours,
    cuisine: business.cuisine,
    brand: business.brand,
    rawTags: JSON.stringify(business.rawTags),
    sourceUpdatedAt: business.sourceUpdatedAt,
    fetchedAt: new Date(),
  };

  const row = await prisma.business.upsert({
    where: { externalId: business.externalId },
    create: { externalId: business.externalId, ...data },
    update: data,
  });

  return row.id;
}

/**
 * Wraps a run so its outcome is written to history whether it succeeded or
 * failed. A failed search is the more interesting record of the two: repeated
 * upstream errors are invisible if only successes are stored.
 */
export async function discoverLeads(input: DiscoverInput): Promise<DiscoveryResult> {
  const startedAt = Date.now();

  try {
    const result = await runDiscovery(input);

    await recordRun(input, {
      durationMs: Date.now() - startedAt,
      summary: result.summary,
    });

    return result;
  } catch (error) {
    await recordRun(input, {
      durationMs: Date.now() - startedAt,
      errorMessage: error instanceof Error ? error.message : 'Discovery failed',
    });

    throw error;
  }
}

async function recordRun(
  input: DiscoverInput,
  outcome: { durationMs: number; summary?: DiscoverySummary; errorMessage?: string }
): Promise<void> {
  try {
    await prisma.discoveryRun.create({
      data: {
        userId: input.userId,
        nicheId: input.nicheId ?? null,
        area: input.area,
        resolvedArea: outcome.summary?.area ?? '',
        region: input.region,
        category: input.category,
        categoryLabel: outcome.summary?.category ?? '',
        requestedCount: input.count,
        source: CREATOR_BY_ID.has(input.category) ? 'youtube' : 'openstreetmap',
        scanned: outcome.summary?.scanned ?? 0,
        alreadySeen: outcome.summary?.alreadySeen ?? 0,
        noMatchingService: outcome.summary?.noMatchingService ?? 0,
        created: outcome.summary?.created ?? 0,
        competitionLevel: outcome.summary?.competitionLevel ?? 'medium',
        durationMs: outcome.durationMs,
        errorMessage: outcome.errorMessage ?? null,
      },
    });
  } catch {
    // History is useful, not essential. Losing an audit row must never turn a
    // successful search into a failed request.
  }
}

async function runDiscovery(input: DiscoverInput): Promise<DiscoveryResult> {
  // A niche is what the search is *for*: its services decide which gaps count,
  // and its id scopes de-duplication so the same café can surface for web work
  // and for video editing without either hiding the other.
  const niche = input.nicheId
    ? await prisma.providerNiche.findFirst({ where: { id: input.nicheId, userId: input.userId } })
    : await ensureNiche(input.userId);

  if (!niche) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Add a line of work first — the engine matches businesses against what you offer.'
    );
  }

  // The audience field accepts a category id or free text. Resolving it here,
  // against this niche's services, is what lets a video editor type "small
  // youtubers" and get channels while a web developer typing the same words
  // still gets something sensible.
  const audience = await resolveAudience(input.category, parseList(niche.services));

  const isCreatorSearch = audience.kind === 'creator';
  const source = isCreatorSearch ? creatorProvider : provider;
  const category = { id: audience.categoryId, label: audience.label };

  const geo = isCreatorSearch
    ? (await source.resolveArea(input.area))!
    : await resolveArea(input.area, input.region);

  // Over-fetch relative to what the provider asked for. Many raw results get
  // filtered out — already seen, or nothing this provider can sell — so asking
  // upstream for exactly `count` would routinely return far fewer.
  const upstreamLimit = Math.min(400, Math.max(60, input.count * 8));

  const businesses = await source.discover(
    { area: input.area, category: audience.categoryId, limit: upstreamLimit },
    geo
  );

  if (businesses.length === 0) {
    return {
      summary: {
        requested: input.count,
        scanned: 0,
        alreadySeen: 0,
        noMatchingService: 0,
        created: 0,
        area: geo.displayName,
        category: category.label,
        competitionLevel: 'medium',
      },
      leads: [],
    };
  }

  // Market context is computed across everything returned for this search, so
  // the competition factor reflects the local category rather than a guess.
  const market: MarketContext = {
    totalInArea: businesses.length,
    withWebsiteInArea: businesses.filter((b) => b.website).length,
  };

  const externalIds = businesses.map((b) => b.externalId);

  // Scoped to this niche, so switching lines of work gives a fresh pool.
  const seen = await prisma.lead.findMany({
    where: {
      userId: input.userId,
      nicheId: niche.id,
      business: { externalId: { in: externalIds } },
    },
    select: { business: { select: { externalId: true } } },
  });
  const seenIds = new Set(seen.map((l) => l.business.externalId));

  const providerContext = toProviderContext(niche, geo);

  // Does this provider sell anything that fixes a website weakness? If so,
  // businesses that already have a site are worth auditing rather than
  // discarding.
  const websiteWorkServices = new Set(
    Object.values(WEBSITE_ISSUES).flatMap((issue) => issue.services)
  );
  const sellsWebsiteWork = providerContext.services.some((s) => websiteWorkServices.has(s));

  const candidates = businesses
    .filter((business) => !seenIds.has(business.externalId))
    .map((business) => {
      const presence = analysePresence(business);
      const match = calculateMatch(business, presence, providerContext, market);
      return { business, presence, match };
    })
    // Nothing to sell means it is not an opportunity, however nice the
    // business — with one exception. A business that HAS a website shows no
    // website-shaped gap here, so a web developer would never see it, even
    // though a slow, insecure, non-responsive site is exactly their work. Those
    // are kept as provisional candidates; the audit below decides whether they
    // survive.
    .filter(
      (candidate) =>
        candidate.match.matchedServices.length > 0 ||
        (sellsWebsiteWork && Boolean(candidate.business.website))
    )
    .sort((a, b) => {
      if (b.match.score !== a.match.score) return b.match.score - a.match.score;
      // Documented tie-break: closer first, then alphabetical, so equal scores
      // are ordered deterministically instead of by upstream response order.
      if (a.match.distanceKm !== b.match.distanceKm) {
        return a.match.distanceKm - b.match.distanceKm;
      }
      return a.business.name.localeCompare(b.business.name);
    });

  // A business with a website is not automatically a worse lead than one
  // without: a slow, insecure, non-responsive site is a redesign waiting to
  // happen. So a shortlist wider than the request is audited first, the
  // weaknesses found are scored, and only then is the final cut taken. Auditing
  // after selection would mean a weak site could never outrank a missing one.
  // The shortlist is the top slice by score PLUS the best candidates that do
  // have a website. Taking the top slice alone would be self-defeating: a
  // missing website scores highest, so no site would ever reach the audit and
  // a weak one could never be found.
  const topByScore = candidates.slice(0, Math.min(candidates.length, input.count * 3));
  const bestWithSite = candidates
    .filter((c) => c.business.website)
    .slice(0, Math.max(input.count * 2, 10));

  const shortlist = [...new Set([...topByScore, ...bestWithSite])];

  const auditTargets = shortlist
    .filter((c) => c.business.website)
    .map((c) => ({ key: c.business.externalId, url: c.business.website as string }));

  const audits: Map<string, WebsiteAudit> =
    auditTargets.length > 0 ? await auditWebsites(auditTargets) : new Map();

  const providerServices = new Set(providerContext.services);

  for (const candidate of shortlist) {
    const audit = audits.get(candidate.business.externalId);
    if (!audit) continue;

    // Only weaknesses this provider can actually fix count toward the score.
    const sellable = audit.issues.filter((issue) =>
      issue.services.some((s) => providerServices.has(s))
    );
    if (sellable.length === 0) continue;

    const weight = sellable.reduce((sum, issue) => sum + issue.weight, 0);
    // Bounded so a pile of minor findings cannot outweigh the six core factors.
    const bonus = Math.min(WEBSITE_WEAKNESS_MAX_BONUS, (weight / 20) * WEBSITE_WEAKNESS_MAX_BONUS);

    candidate.match.score = Math.min(100, Math.round((candidate.match.score + bonus) * 10) / 10);
    candidate.match.matchedServices = [
      ...new Set([
        ...candidate.match.matchedServices,
        ...sellable.flatMap((i) => i.services.filter((s) => providerServices.has(s))),
      ]),
    ];
  }

  // Drop the provisional candidates whose audit found nothing sellable. They
  // were only admitted on the chance their site was weak; a clean site means
  // there is genuinely no work here.
  const ranked = shortlist.filter((c) => c.match.matchedServices.length > 0);

  // Re-rank now that website weaknesses have been priced in.
  ranked.sort((a, b) => {
    if (b.match.score !== a.match.score) return b.match.score - a.match.score;
    if (a.match.distanceKm !== b.match.distanceKm) return a.match.distanceKm - b.match.distanceKm;
    return a.business.name.localeCompare(b.business.name);
  });

  const selected = ranked.slice(0, input.count);

  // Collected as they are written, so the response describes exactly this run
  // rather than re-querying and accidentally returning older, higher-scoring
  // leads — which would make a second search look like it repeated itself.
  const createdLeads: LeadDto[] = [];
  let competitionLevel = 'medium';

  for (const candidate of selected) {
    const audit = audits.get(candidate.business.externalId);
    const businessId = await upsertBusiness(candidate.business, audit);
    competitionLevel = candidate.match.competitionLevel;

    // Website weaknesses are appended to the reasons the provider sees, so a
    // business that has a site still shows a concrete reason to approach it.
    const reasons = audit
      ? [...candidate.match.reasons, ...audit.issues.map((issue) => `${issue.label}.`)]
      : candidate.match.reasons;

    try {
      const row = await prisma.lead.create({
        include: { business: true },
        data: {
          userId: input.userId,
          nicheId: niche.id,
          businessId,
          score: candidate.match.score,
          industryFit: candidate.match.industryFit,
          serviceGapFit: candidate.match.serviceGapFit,
          locationFit: candidate.match.locationFit,
          budgetFit: candidate.match.budgetFit,
          opportunitySize: candidate.match.opportunitySize,
          freshness: candidate.match.freshness,
          competition: candidate.match.competition,
          competitionLevel: candidate.match.competitionLevel,
          distanceKm: candidate.match.distanceKm,
          detectedNeeds: JSON.stringify([
            ...candidate.match.detectedNeeds,
            ...(audit?.issues.map((i) => i.id) ?? []),
          ]),
          reasons: JSON.stringify(reasons),
          services: JSON.stringify(candidate.match.matchedServices),
          searchArea: geo.displayName,
          searchCategory: category.label,
        },
      });
      createdLeads.push(toLeadDto(row));
    } catch (error) {
      // P2002 means a concurrent run inserted this pair first. That is the
      // de-duplication rule working, not a failure.
      if ((error as { code?: string }).code !== 'P2002') throw error;
    }
  }

  const noMatchingService = businesses.length - seenIds.size - candidates.length;

  return {
    summary: {
      requested: input.count,
      scanned: businesses.length,
      alreadySeen: seenIds.size,
      noMatchingService: Math.max(0, noMatchingService),
      created: createdLeads.length,
      area: geo.displayName,
      category: category.label,
      competitionLevel,
    },
    leads: createdLeads,
  };
}

// ─── Reading leads back ───────────────────────────────────────────────────────

export interface LeadFilters {
  status?: string;
  category?: string;
  minScore?: number;
  search?: string;
  page: number;
  pageSize: number;
}

export async function listLeads(userId: string, filters: LeadFilters) {
  const where = {
    userId,
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.minScore ? { score: { gte: filters.minScore } } : {}),
    ...(filters.category ? { business: { category: filters.category } } : {}),
    ...(filters.search
      ? {
          business: {
            ...(filters.category ? { category: filters.category } : {}),
            OR: [
              { name: { contains: filters.search } },
              { address: { contains: filters.search } },
              { city: { contains: filters.search } },
            ],
          },
        }
      : {}),
  };

  const [total, rows] = await Promise.all([
    prisma.lead.count({ where }),
    prisma.lead.findMany({
      where,
      include: { business: true },
      orderBy: [{ score: 'desc' }, { createdAt: 'desc' }],
      skip: (filters.page - 1) * filters.pageSize,
      take: filters.pageSize,
    }),
  ]);

  return {
    items: rows.map(toLeadDto),
    pagination: {
      page: filters.page,
      pageSize: filters.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / filters.pageSize)),
    },
  };
}

export async function getLead(userId: string, leadId: string) {
  // Scoped by userId, not just id: this is the ownership check that stops one
  // provider reading another provider's leads by guessing an id.
  const lead = await prisma.lead.findFirst({
    where: { id: leadId, userId },
    include: { business: true },
  });

  return lead ? toLeadDto(lead) : null;
}

const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  new: ['saved', 'not_interested'],
  saved: ['contacted', 'not_interested', 'new'],
  contacted: ['interested', 'not_interested'],
  interested: ['converted', 'not_interested'],
  not_interested: ['saved'],
  converted: [],
};

export async function updateLeadStatus(userId: string, leadId: string, status: string) {
  const lead = await prisma.lead.findFirst({ where: { id: leadId, userId } });
  if (!lead) return null;

  const allowed = ALLOWED_TRANSITIONS[lead.status] ?? [];

  if (lead.status !== status && !allowed.includes(status)) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      `Cannot move a lead from "${lead.status}" to "${status}".`,
      { from: lead.status, to: status, allowed }
    );
  }

  const updated = await prisma.lead.update({
    where: { id: lead.id },
    data: { status },
    include: { business: true },
  });

  return toLeadDto(updated);
}

type LeadWithBusiness = Awaited<ReturnType<typeof prisma.lead.findFirstOrThrow>> & {
  business: Awaited<ReturnType<typeof prisma.business.findFirstOrThrow>>;
};

export type LeadDto = ReturnType<typeof toLeadDto>;

function toLeadDto(lead: LeadWithBusiness) {
  const needs = parseList(lead.detectedNeeds);

  const contactChannels = buildContactChannels({
    name: lead.business.name,
    city: lead.business.city,
    country: lead.business.country,
    address: lead.business.address,
    latitude: lead.business.latitude,
    longitude: lead.business.longitude,
    externalId: lead.business.externalId,
    phone: lead.business.phone,
    email: lead.business.email,
    website: lead.business.website,
    facebook: lead.business.facebook,
    instagram: lead.business.instagram,
    siteEmails: parseList(lead.business.siteEmails),
    sitePhones: parseList(lead.business.sitePhones),
    contactPage: lead.business.contactPage,
    siteSocials: parseList(lead.business.siteSocials),
    channelUrl: (JSON.parse(lead.business.rawTags || '{}') as Record<string,string>).channelUrl ?? null,
  });

  return {
    id: lead.id,
    score: lead.score,
    status: lead.status,
    notes: lead.notes,
    distanceKm: lead.distanceKm,
    competitionLevel: lead.competitionLevel,
    searchArea: lead.searchArea,
    searchCategory: lead.searchCategory,
    createdAt: lead.createdAt.toISOString(),
    breakdown: {
      industryFit: lead.industryFit,
      serviceGapFit: lead.serviceGapFit,
      locationFit: lead.locationFit,
      budgetFit: lead.budgetFit,
      opportunitySize: lead.opportunitySize,
      freshness: lead.freshness,
      competition: lead.competition,
    },
    // Needs come from two catalogues: gaps in the map data, and weaknesses
    // found on the website itself.
    detectedNeeds: needs.map((id) => ({
      id,
      label: GAP_BY_ID.get(id)?.label ?? WEBSITE_ISSUES[id]?.label ?? id,
    })),
    reasons: parseList(lead.reasons),
    services: parseList(lead.services),
    nicheId: lead.nicheId,
    contactChannels,
    hasDirectContact: hasDirectContact(contactChannels),
    business: {
      id: lead.business.id,
      externalId: lead.business.externalId,
      name: lead.business.name,
      category: lead.business.category,
      categoryLabel: lead.business.categoryLabel,
      address: lead.business.address,
      city: lead.business.city,
      area: lead.business.area,
      country: lead.business.country,
      countryCode: lead.business.countryCode,
      currency: lead.business.currency,
      latitude: lead.business.latitude,
      longitude: lead.business.longitude,
      phone: lead.business.phone,
      email: lead.business.email,
      website: lead.business.website,
      operator: lead.business.operator,
      websiteStatus: lead.business.websiteStatus,
      websiteIssues: parseList(lead.business.websiteIssues).map((id) => ({
        id,
        label: WEBSITE_ISSUES[id]?.label ?? id,
      })),
      facebook: lead.business.facebook,
      instagram: lead.business.instagram,
      openingHours: lead.business.openingHours,
      cuisine: lead.business.cuisine,
      // A direct link to the place, so the provider can verify anything we say.
      mapUrl: `https://www.openstreetmap.org/${lead.business.externalId.replace('osm:', '')}`,
      sourceUpdatedAt: lead.business.sourceUpdatedAt?.toISOString() ?? null,
    },
  };
}
