// ─── Audience resolution ──────────────────────────────────────────────────────
// Turns whatever the provider typed into the "who do you want" box into a
// category the discovery layer understands.
//
// The box used to be a fixed dropdown of physical business types, which meant a
// video editor was offered "Event venues" and never "content creators" — the
// clients they actually have. Two changes fix that: the suggestions are now
// derived from the active line of work, and anything can be typed instead.
//
// Resolution order is deliberate:
//   1. exact category id            — the UI sends these when a chip is picked
//   2. keyword match                — instant, free, covers the common phrasings
//   3. language model               — handles everything else
//   4. fall back to the niche's best suggestion, never to a hard error

import { BUSINESS_CATEGORIES, CATEGORY_BY_ID } from '../constants/categories';
import { CREATOR_BY_ID, CREATOR_CATEGORIES } from '../constants/creators';
import { suggestedCategoriesFor } from '../constants/gaps';
import { env } from '../config/env';
import { getModelChain } from './settings.service';

export interface ResolvedAudience {
  categoryId: string;
  label: string;
  kind: 'place' | 'creator';
  /** How the match was made, surfaced so the UI can say "we read that as…". */
  matchedVia: 'exact' | 'keyword' | 'ai' | 'fallback';
}

const ALL = [
  ...BUSINESS_CATEGORIES.map((c) => ({ id: c.id, label: c.label, kind: 'place' as const })),
  ...CREATOR_CATEGORIES.map((c) => ({ id: c.id, label: c.label, kind: 'creator' as const })),
];

function describe(id: string, matchedVia: ResolvedAudience['matchedVia']): ResolvedAudience | null {
  const place = CATEGORY_BY_ID.get(id);
  if (place) return { categoryId: place.id, label: place.label, kind: 'place', matchedVia };

  const creator = CREATOR_BY_ID.get(id);
  if (creator) return { categoryId: creator.id, label: creator.label, kind: 'creator', matchedVia };

  return null;
}

/**
 * Phrases people actually type. Creator terms come first because "small
 * youtubers" and "content creators" are the cases the old dropdown could not
 * express at all.
 */
const KEYWORDS: Record<string, string[]> = {
  creator_food: ['food channel', 'cooking channel', 'food vlogger', 'recipe channel', 'food creator'],
  creator_travel: ['travel vlogger', 'travel channel', 'travel creator'],
  creator_fitness: ['fitness influencer', 'fitness channel', 'fitness creator', 'gym influencer'],
  creator_beauty: ['beauty influencer', 'makeup channel', 'fashion influencer', 'beauty creator'],
  creator_tech: ['tech channel', 'tech reviewer', 'tech youtuber', 'gadget channel'],
  creator_education: ['educational channel', 'tutorial channel', 'teacher channel', 'coaching channel'],
  creator_gaming: ['gaming channel', 'gamer', 'streamer', 'gaming youtuber'],
  creator_music: ['musician', 'music channel', 'singer', 'band'],
  creator_comedy: ['comedy channel', 'sketch channel', 'comedian'],
  creator_business: ['finance channel', 'business channel', 'startup channel'],

  restaurant: ['restaurant', 'dining', 'eatery', 'mess', 'hotel food'],
  cafe: ['cafe', 'café', 'coffee shop', 'tea shop'],
  bakery: ['bakery', 'cake shop', 'patisserie'],
  fast_food: ['fast food', 'takeaway', 'quick service'],
  salon: ['salon', 'parlour', 'parlor', 'spa', 'barber', 'beauty shop'],
  gym: ['gym', 'fitness centre', 'fitness center', 'yoga studio'],
  hotel: ['hotel', 'resort', 'guest house', 'homestay', 'lodge'],
  retail: ['shop', 'store', 'boutique', 'clothing store', 'retail'],
  supermarket: ['supermarket', 'grocery', 'kirana', 'provision store'],
  jewellery: ['jewellery', 'jewelry', 'goldsmith'],
  healthcare: ['clinic', 'hospital', 'doctor', 'dentist', 'healthcare'],
  pharmacy: ['pharmacy', 'medical store', 'chemist'],
  education: ['school', 'college', 'coaching', 'tuition', 'academy'],
  real_estate: ['real estate', 'property', 'builder', 'realtor'],
  automotive: ['car', 'garage', 'automotive', 'bike shop', 'workshop'],
  photography: ['photo studio', 'photography studio'],
  events: ['event venue', 'banquet', 'wedding hall', 'marriage hall', 'convention'],
  travel: ['travel agency', 'tour operator', 'travel agent'],
};

/** Broad terms that only say "creators", without naming a topic. */
const GENERIC_CREATOR_TERMS = [
  'content creator',
  'creators',
  'youtuber',
  'youtubers',
  'influencer',
  'influencers',
  'instagram creator',
  'small creators',
  'channels',
  'vlogger',
  'streamers',
];

function keywordMatch(text: string): string | null {
  const normalised = text.toLowerCase().trim();

  // Longest phrases first so "travel agency" beats a bare "travel".
  const entries = Object.entries(KEYWORDS).flatMap(([id, phrases]) =>
    phrases.map((phrase) => ({ id, phrase }))
  );
  entries.sort((a, b) => b.phrase.length - a.phrase.length);

  for (const { id, phrase } of entries) {
    if (normalised.includes(phrase)) return id;
  }

  return null;
}

const SYSTEM_PROMPT = `You map a freelancer's description of the clients they want onto one category id.

Return ONLY JSON: {"categoryId": string}

Physical business categories:
${BUSINESS_CATEGORIES.map((c) => `${c.id} = ${c.label}`).join('\n')}

Online creator categories (people who publish on YouTube):
${CREATOR_CATEGORIES.map((c) => `${c.id} = ${c.label}`).join('\n')}

Rules:
- Pick the single closest id. Never invent one.
- "content creators", "small youtubers", "influencers" are creator categories, not businesses.
- If the text names a topic, use the matching creator category (cooking -> creator_food).
- If it names a physical business, use that business category.`;

async function aiMatch(text: string): Promise<string | null> {
  if (!env.aiEnabled) return null;

  const chain = await getModelChain();

  for (const model of chain) {
    try {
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
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: text },
          ],
        }),
        signal: AbortSignal.timeout(20000),
      });

      if (!response.ok) continue;

      const body = (await response.json()) as { choices?: { message?: { content?: string } }[] };
      const content = body.choices?.[0]?.message?.content ?? '';

      const start = content.indexOf('{');
      const end = content.lastIndexOf('}');
      if (start === -1 || end <= start) continue;

      const parsed = JSON.parse(content.slice(start, end + 1)) as { categoryId?: string };
      const id = String(parsed.categoryId ?? '').trim();

      // Only ids we actually know are accepted; a hallucinated one is discarded
      // and the next model gets a turn.
      if (ALL.some((c) => c.id === id)) return id;
    } catch {
      // Try the next model.
    }
  }

  return null;
}

/**
 * @param text   Whatever the provider typed, or a category id from the UI.
 * @param services The active niche's services, used to pick a sensible default.
 */
export async function resolveAudience(text: string, services: string[]): Promise<ResolvedAudience> {
  const trimmed = text.trim();

  // 1. Already an id.
  const exact = describe(trimmed, 'exact');
  if (exact) return exact;

  // 2. Keywords.
  const keyword = keywordMatch(trimmed);
  if (keyword) {
    const resolved = describe(keyword, 'keyword');
    if (resolved) return resolved;
  }

  // A generic "creators" gets the creator category this trade suits best,
  // rather than arbitrarily picking food.
  if (GENERIC_CREATOR_TERMS.some((term) => trimmed.toLowerCase().includes(term))) {
    const preferred = suggestedCategoriesFor(services).find((id) => CREATOR_BY_ID.has(id));
    const resolved = describe(preferred ?? 'creator_tech', 'keyword');
    if (resolved) return resolved;
  }

  // 3. Language model.
  const ai = await aiMatch(trimmed);
  if (ai) {
    const resolved = describe(ai, 'ai');
    if (resolved) return resolved;
  }

  // 4. Never fail: fall back to whatever this trade normally sells to.
  const fallback = suggestedCategoriesFor(services)[0] ?? 'restaurant';
  return describe(fallback, 'fallback') ?? {
    categoryId: 'restaurant',
    label: 'Restaurants',
    kind: 'place',
    matchedVia: 'fallback',
  };
}

/** Categories ordered by how well they suit a set of services, best first. */
export function rankedCategoriesFor(services: string[]) {
  const preferred = suggestedCategoriesFor(services);

  // Some trades genuinely sell to everyone — a web developer's client is any
  // business without a website. Those services carry no category preference, so
  // rather than returning an empty suggestion list (which reads as "nothing
  // available"), every category is offered, physical businesses first.
  if (preferred.length === 0) {
    return [...ALL]
      .sort((a, b) => {
        if (a.kind !== b.kind) return a.kind === 'place' ? -1 : 1;
        return a.label.localeCompare(b.label);
      })
      .map((c) => ({ ...c, suggested: true }));
  }

  const rank = new Map(preferred.map((id, i) => [id, i]));

  return [...ALL]
    .sort((a, b) => {
      const ra = rank.get(a.id) ?? Number.MAX_SAFE_INTEGER;
      const rb = rank.get(b.id) ?? Number.MAX_SAFE_INTEGER;
      if (ra !== rb) return ra - rb;
      return a.label.localeCompare(b.label);
    })
    .map((c) => ({ ...c, suggested: rank.has(c.id) }));
}
