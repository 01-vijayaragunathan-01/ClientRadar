// ─── AI service ───────────────────────────────────────────────────────────────
// AI has exactly one job here: read a freelancer's free-text description of
// their work and propose structured fields — services, target industries,
// budget, location. It never scores, ranks, or decides what the provider is
// allowed to see. Everything it returns is validated against a Zod schema and
// shown to the provider for confirmation before it is used.
//
// The whole path is optional. With no API key configured, or on any failure at
// all, a deterministic keyword extractor produces the same shape, so discovery
// keeps working and AI is never a single point of failure.

import { z } from 'zod';
import { env } from '../../config/env';
import { BUSINESS_CATEGORIES } from '../../constants/categories';
import { KNOWN_SERVICES } from '../../constants/gaps';
import { getModelChain } from '../settings.service';

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';

const CATEGORY_IDS = BUSINESS_CATEGORIES.map((c) => c.id);

/**
 * What the model is allowed to return.
 *
 * Deliberately tolerant. An earlier version required budget and location, which
 * meant a perfectly good answer to "I build websites for small businesses" was
 * rejected outright — the description mentions neither a price nor a city, so
 * the model correctly omitted both and the whole response was thrown away as
 * invalid. Absent fields are normal, not errors: they become empty here and the
 * provider fills them in on the confirmation screen.
 *
 * Numbers are coerced because models frequently return "20000" as a string.
 */
export const parsedProfileSchema = z.object({
  professionalType: z.string().max(60).default('Service provider'),
  services: z.array(z.string()).max(30).default([]),
  targetIndustries: z.array(z.string()).max(30).default([]),
  budget: z
    .object({
      min: z.coerce.number().min(0).max(100_000_000).catch(0).default(0),
      max: z.coerce.number().min(0).max(100_000_000).catch(0).default(0),
    })
    .default({ min: 0, max: 0 }),
  location: z
    .object({
      city: z.string().max(80).catch('').default(''),
      radiusKm: z.coerce.number().min(0).max(2000).catch(25).default(25),
    })
    .default({ city: '', radiusKm: 25 }),
  summary: z.string().max(400).optional(),
});

export type ParsedProfile = z.infer<typeof parsedProfileSchema>;

export interface ParseResult {
  profile: ParsedProfile;
  /** How the result was produced, surfaced to the UI so the provider knows. */
  source: 'ai' | 'fallback';
  /** Which model answered, when one did. */
  model?: string;
  /** Populated when AI was attempted and failed. */
  warning?: string;
}

// ─── Deterministic fallback ───────────────────────────────────────────────────

const SERVICE_KEYWORDS: Record<string, string[]> = {
  website_dev: ['website', 'web site', 'web development', 'webpage', 'wordpress', 'web design'],
  landing_page: ['landing page'],
  ecommerce: ['ecommerce', 'e-commerce', 'online store', 'shopify', 'online shop'],
  mobile_app: ['mobile app', 'android', 'ios', 'flutter', 'react native'],
  online_menu: ['menu'],
  booking_system: ['booking', 'appointment', 'reservation', 'scheduling'],
  whatsapp_ordering: ['whatsapp'],
  ui_ux: ['ui', 'ux', 'user interface', 'user experience', 'figma'],
  branding: ['branding', 'brand identity', 'rebrand'],
  logo_design: ['logo'],
  print_design: ['print', 'brochure', 'flyer', 'poster', 'packaging'],
  photography: ['photography', 'photographer', 'photoshoot', 'photos'],
  portrait_photography: ['portrait', 'headshot', 'portraits'],
  product_photos: ['product photo', 'product shoot', 'catalogue'],
  food_photography: ['food photography', 'food photo', 'menu shoot'],
  event_photography: ['event photography', 'wedding photography', 'wedding photographer'],
  interior_photography: ['interior photography', 'architecture photography'],
  drone: ['drone', 'aerial'],
  video_editing: ['video edit', 'videographer', 'film', 'video editing'],
  reels_production: ['reels', 'short form', 'shorts', 'tiktok'],

  // Craft and physical trades. Without these a maker falls through to a
  // digital service and is shown web-development leads.
  cardboard_craft: ['cardboard', 'paper craft', 'papercraft', 'carton', 'corrugated'],
  handmade_goods: ['handmade', 'handcraft', 'hand craft', 'artisan', 'craft maker', 'crafts'],
  resin_art: ['resin', 'epoxy'],
  custom_decor: ['decor', 'decoration', 'wall piece'],
  murals: ['mural', 'wall painting', 'graffiti'],
  framing: ['framing', 'frames'],
  merchandise: ['merchandise', 'merch', 'tshirt', 't-shirt'],
  gifting: ['gifting', 'hamper', 'gift box'],
  uniforms: ['uniform', 'workwear'],
  interior_styling: ['interior styling', 'interior design', 'styling'],
  packaging_design: ['packaging', 'package design', 'label design'],
  signage: ['signage', 'signboard', 'storefront sign', 'sign board'],
  illustration: ['illustration', 'illustrator', 'drawing', 'sketch'],
  calligraphy: ['calligraphy', 'lettering', 'hand lettering'],
  menu_design: ['menu design'],
  social_media: ['social media', 'instagram', 'facebook', 'smm', 'content calendar'],
  seo: ['seo', 'search engine', 'ranking'],
  content_writing: ['content writing', 'copywriting', 'blog', 'copywriter', 'content'],
  google_ads: ['google ads', 'ppc', 'adwords', 'paid ads'],
  email_marketing: ['email marketing', 'newsletter', 'mailchimp'],
  business_consulting: ['consulting', 'consultant', 'strategy session'],
  digital_strategy: ['digital strategy', 'digital marketing', 'growth'],
};

const INDUSTRY_KEYWORDS: Record<string, string[]> = {
  restaurant: ['restaurant', 'dining', 'eatery', 'food'],
  cafe: ['cafe', 'café', 'coffee'],
  bakery: ['bakery', 'bakeries', 'cake'],
  fast_food: ['fast food', 'takeaway', 'quick service'],
  salon: ['salon', 'spa', 'parlour', 'parlor', 'barber', 'beauty'],
  gym: ['gym', 'fitness', 'yoga', 'crossfit'],
  hotel: ['hotel', 'resort', 'homestay', 'guest house', 'hospitality'],
  retail: ['retail', 'boutique', 'store', 'shop', 'clothing', 'fashion'],
  supermarket: ['supermarket', 'grocery', 'kirana'],
  jewellery: ['jewellery', 'jewelry', 'goldsmith'],
  healthcare: ['clinic', 'hospital', 'doctor', 'dental', 'healthcare', 'dentist'],
  pharmacy: ['pharmacy', 'medical store', 'chemist'],
  education: ['school', 'college', 'coaching', 'tuition', 'education', 'academy'],
  real_estate: ['real estate', 'property', 'builder', 'realtor'],
  automotive: ['automotive', 'car', 'garage', 'bike', 'workshop'],
  photography: ['photo studio', 'studio'],
  events: ['event', 'wedding', 'banquet'],
  // Deliberately specific: a bare "travel" matches "I travel up to 25 km",
  // which is a statement about the provider, not a target industry.
  travel: ['travel agency', 'travel agent', 'tour operator', 'tours and travels', 'travel company'],
};

/** Indian cities the fallback can recognise without a geocoding round trip. */
const CITY_HINTS = [
  'chennai', 'madurai', 'coimbatore', 'bengaluru', 'bangalore', 'mumbai', 'delhi',
  'hyderabad', 'pune', 'kolkata', 'kochi', 'trichy', 'tiruchirappalli', 'salem',
  'tirunelveli', 'erode', 'vellore', 'thanjavur', 'ahmedabad', 'jaipur', 'lucknow',
];

function matchKeywords(text: string, table: Record<string, string[]>): string[] {
  return Object.entries(table)
    .filter(([, keywords]) => keywords.some((k) => text.includes(k)))
    .map(([id]) => id);
}

/**
 * Reads amounts written the way people actually write them: "20k", "₹20,000",
 * "1.5 lakh", "20000".
 */
function extractBudget(text: string): { min: number; max: number } {
  const amounts: number[] = [];

  const pattern = /(?:₹|rs\.?\s*)?(\d+(?:[.,]\d+)?)\s*(k|thousand|lakh|lakhs|l|cr|crore)?/gi;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    const raw = Number(match[1].replace(/,/g, ''));
    if (!Number.isFinite(raw)) continue;

    const unit = (match[2] ?? '').toLowerCase();
    let value = raw;
    if (unit === 'k' || unit === 'thousand') value = raw * 1_000;
    else if (unit === 'lakh' || unit === 'lakhs' || unit === 'l') value = raw * 100_000;
    else if (unit === 'cr' || unit === 'crore') value = raw * 10_000_000;

    // Ignore small bare numbers — they are usually radii or counts, not money.
    if (value >= 1_000) amounts.push(value);
  }

  if (amounts.length === 0) return { min: 0, max: 0 };
  if (amounts.length === 1) return { min: amounts[0], max: amounts[0] };

  const sorted = [...amounts].sort((a, b) => a - b);
  return { min: sorted[0], max: sorted[sorted.length - 1] };
}

function extractCity(text: string): string {
  const found = CITY_HINTS.find((city) => text.includes(city));
  if (!found) return '';
  return found.charAt(0).toUpperCase() + found.slice(1);
}

function extractRadius(text: string): number {
  const match = /(\d{1,4})\s*(?:km|kilometre|kilometer)/i.exec(text);
  const value = match ? Number(match[1]) : NaN;
  return Number.isFinite(value) ? Math.min(value, 2000) : 25;
}

export function parseProfileDeterministically(description: string): ParsedProfile {
  const text = description.toLowerCase();

  const services = matchKeywords(text, SERVICE_KEYWORDS);
  const targetIndustries = matchKeywords(text, INDUSTRY_KEYWORDS);

  // Deliberately no default service here. Falling back to a generic digital
  // service is what previously turned "I make cardboard crafts" into a web
  // developer's lead list — a wrong answer presented confidently. An empty list
  // is honest, and the caller surfaces it as "tell us more" instead.

  const professionalType = services.includes('cardboard_craft')
    ? 'Craft maker'
    : services.includes('resin_art')
      ? 'Resin artist'
      : services.includes('handmade_goods')
        ? 'Maker'
        : services.includes('portrait_photography')
          ? 'Portrait photographer'
          : services.includes('website_dev')
            ? 'Web developer'
            : services.includes('photography')
              ? 'Photographer'
              : services.includes('social_media')
                ? 'Social media manager'
                : services.includes('video_editing') || services.includes('reels_production')
                  ? 'Video editor'
                  : services.includes('seo')
                    ? 'SEO specialist'
                    : 'Service provider';

  return {
    professionalType,
    services,
    targetIndustries,
    budget: extractBudget(text),
    location: { city: extractCity(text), radiusKm: extractRadius(text) },
    summary: undefined,
  };
}

// ─── OpenRouter ───────────────────────────────────────────────────────────────

const SYSTEM_PROMPT = `You extract structured data from a freelancer's description of their own services.

Return ONLY a JSON object, no prose and no markdown fences, with exactly this shape:
{
  "professionalType": string,
  "services": string[],
  "targetIndustries": string[],
  "budget": { "min": number, "max": number },
  "location": { "city": string, "radiusKm": number },
  "summary": string
}

Rules:
- "services" MUST use only these ids: ${KNOWN_SERVICES.join(', ')}
- Choose the ids that describe the provider's ACTUAL trade. A maker of physical
  objects is not a digital service: "I make cardboard crafts" is cardboard_craft
  and handmade_goods, never website_dev or digital_strategy.
- Return an empty services array rather than guessing if nothing fits.
- "targetIndustries" should be the businesses that BUY this trade. A craft maker
  sells to retail, bakeries and gift shops; a portrait photographer sells to
  salons, gyms and clinics; a web developer sells to anyone without a website.
- "targetIndustries" MUST use only these ids: ${CATEGORY_IDS.join(', ')}
- Budget is a plain number in the local currency. Use 0 when not stated.
- radiusKm defaults to 25 when not stated.
- Never invent a city that is not mentioned; use "" instead.
- "summary" is one sentence describing the provider, under 200 characters.`;

interface OpenRouterResponse {
  choices?: { message?: { content?: string } }[];
  error?: { message?: string };
}

async function callModel(model: string, description: string): Promise<string> {
  const response = await fetch(OPENROUTER_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.OPENROUTER_API_KEY}`,
      'Content-Type': 'application/json',
      // OpenRouter uses these for attribution on free models.
      'HTTP-Referer': env.FRONTEND_URL,
      'X-Title': 'ClientRadar',
    },
    body: JSON.stringify({
      model,
      temperature: 0.1,
      max_tokens: 700,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: description },
      ],
    }),
    signal: AbortSignal.timeout(30000),
  });

  const body = (await response.json()) as OpenRouterResponse;

  if (!response.ok) {
    throw new Error(body.error?.message ?? `OpenRouter returned ${response.status}`);
  }

  const content = body.choices?.[0]?.message?.content;
  if (!content) throw new Error('Model returned an empty response');

  return content;
}

/**
 * Walks the configured model chain until one returns parseable JSON. A model
 * can fail three ways — HTTP error, unavailable-for-free, or valid text that
 * is not the JSON we asked for — and all three should move to the next model
 * rather than dropping the user to keyword matching.
 */
async function callOpenRouter(
  description: string
): Promise<{ profile: ParsedProfile; model: string }> {
  const failures: string[] = [];

  // Read from settings, not env: an operator can swap the model from the admin
  // screen when a free one is withdrawn, and it takes effect on the next call.
  const chain = await getModelChain();

  for (const model of chain) {
    // Free endpoints fail intermittently — "Provider returned error" on one
    // call and a clean response on the next — so each model gets a second
    // attempt before the chain moves on. Without this a single blip drops the
    // user to keyword matching even though the model is fine.
    for (let attempt = 1; attempt <= 2; attempt += 1) {
      try {
        const raw = await callModel(model, description);
        const profile = parsedProfileSchema.parse(extractJson(raw));
        return { profile, model };
      } catch (error) {
        const message = error instanceof Error ? error.message : 'failed';
        failures.push(`${model} (attempt ${attempt}): ${message}`);

        // A malformed response will be malformed again; only transport and
        // provider-side errors are worth repeating.
        const worthRetrying = /provider returned error|timeout|429|502|503|504|fetch failed/i.test(
          message
        );
        if (!worthRetrying || attempt === 2) break;

        await new Promise((resolve) => setTimeout(resolve, 700));
      }
    }
  }

  throw new Error(failures.join(' | '));
}

/** Models sometimes wrap JSON in prose or fences despite instructions. */
function extractJson(raw: string): unknown {
  const trimmed = raw.trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();

  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start === -1 || end <= start) throw new Error('No JSON object found in AI response');
    return JSON.parse(trimmed.slice(start, end + 1));
  }
}

/** Drops ids the model invented, so a hallucinated service cannot enter scoring. */
function sanitise(profile: ParsedProfile): ParsedProfile {
  const services = profile.services.filter((s) => KNOWN_SERVICES.includes(s));
  const targetIndustries = profile.targetIndustries.filter((i) => CATEGORY_IDS.includes(i));

  const min = Math.max(0, profile.budget.min);
  const max = Math.max(0, profile.budget.max);

  return {
    ...profile,
    // Kept empty rather than substituted. A wrong service silently becomes a
    // wrong lead list, which is worse than an empty one the provider can fix.
    services,
    targetIndustries,
    // A model that swaps the bounds should not produce an impossible range.
    budget: { min: Math.min(min, max), max: Math.max(min, max) },
    location: {
      city: profile.location.city.trim(),
      radiusKm: Number.isFinite(profile.location.radiusKm) ? profile.location.radiusKm : 25,
    },
  };
}

export async function parseProviderDescription(description: string): Promise<ParseResult> {
  const fallback = parseProfileDeterministically(description);

  if (!env.aiEnabled) {
    return { profile: fallback, source: 'fallback' };
  }

  try {
    const { profile, model } = await callOpenRouter(description);
    return { profile: sanitise(profile), source: 'ai', model };
  } catch (error) {
    // Malformed JSON, a timeout, a rate limit, an unreachable provider — the
    // provider still gets a usable profile they can correct by hand.
    return {
      profile: fallback,
      source: 'fallback',
      warning:
        error instanceof Error
          ? `AI analysis is temporarily unavailable (${error.message}). These fields were extracted automatically — please check them.`
          : 'AI analysis is temporarily unavailable. Please check these fields.',
    };
  }
}
