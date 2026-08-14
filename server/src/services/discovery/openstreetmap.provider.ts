// ─── OpenStreetMap discovery provider ─────────────────────────────────────────
// Uses two public, key-free APIs:
//
//   Nominatim — turns "Madurai" into a bounding box.
//   Overpass  — returns businesses tagged inside that box.
//
// Both are free and officially public, but they are donated infrastructure with
// a published usage policy, so this provider identifies itself, sends one
// request at a time, and caches aggressively upstream of here. Nothing is
// scraped: these are documented APIs returning structured data.

import { CATEGORY_BY_ID } from '../../constants/categories';
import { currencyForCountry } from '../../constants/currency';
import { AppError } from '../../utils/errors';
import type {
  BusinessDiscoveryProvider,
  DiscoveredBusiness,
  DiscoveryCriteria,
  GeoArea,
} from './types';

const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';

/**
 * Public Overpass instances are donated and frequently return 504 under load.
 * They mirror the same dataset, so a failure on one is retried on the next
 * before the user ever sees an error.
 */
const OVERPASS_MIRRORS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
];

// Nominatim's policy requires a genuine identifying User-Agent. A generic one
// gets blocked, and rightly so.
const USER_AGENT = 'ClientRadar/1.0 (opportunity discovery for service providers)';

interface NominatimResult {
  display_name: string;
  lat: string;
  lon: string;
  /** [south, north, west, east] as strings. */
  boundingbox: [string, string, string, string];
  address?: Record<string, string>;
}

interface OverpassElement {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  timestamp?: string;
  tags?: Record<string, string>;
}

async function fetchJson<T>(url: string, init: RequestInit, timeoutMs: number): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/json', ...(init.headers ?? {}) },
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (response.status === 429) {
    throw new AppError(
      503,
      'INTERNAL_ERROR',
      'The map data service is rate limiting us. Wait a minute and search again.'
    );
  }

  if (!response.ok) {
    throw new AppError(
      503,
      'INTERNAL_ERROR',
      `Map data service returned ${response.status}. Try a different area or retry shortly.`
    );
  }

  return (await response.json()) as T;
}

/** First non-empty value among a set of tag aliases. */
function pickTag(tags: Record<string, string>, keys: string[]): string | null {
  for (const key of keys) {
    const value = tags[key];
    if (value && value.trim().length > 0) return value.trim();
  }
  return null;
}

function buildAddress(tags: Record<string, string>): string {
  const parts = [
    [tags['addr:housenumber'], tags['addr:street']].filter(Boolean).join(' '),
    tags['addr:suburb'] ?? tags['addr:neighbourhood'],
    tags['addr:city'] ?? tags['addr:town'] ?? tags['addr:village'],
    tags['addr:postcode'],
  ].filter((p): p is string => Boolean(p && p.trim()));

  return [...new Set(parts)].join(', ');
}

/** Normalises a social handle or URL down to something displayable. */
function normaliseSocial(value: string | null, host: string): string | null {
  if (!value) return null;
  if (value.startsWith('http')) return value;
  return `https://${host}/${value.replace(/^@/, '')}`;
}

export class OpenStreetMapProvider implements BusinessDiscoveryProvider {
  readonly name = 'openstreetmap';

  async resolveArea(area: string): Promise<GeoArea | null> {
    const params = new URLSearchParams({
      q: area,
      format: 'json',
      limit: '1',
      addressdetails: '1',
    });

    const results = await fetchJson<NominatimResult[]>(
      `${NOMINATIM_URL}?${params.toString()}`,
      { method: 'GET' },
      15000
    );

    const match = results[0];
    if (!match) return null;

    const [south, north, west, east] = match.boundingbox.map(Number);

    const address = match.address ?? {};
    const city =
      address.city ?? address.town ?? address.village ?? address.state_district ?? area;

    return {
      displayName: match.display_name,
      city,
      country: address.country ?? '',
      countryCode: (address.country_code ?? '').toLowerCase(),
      latitude: Number(match.lat),
      longitude: Number(match.lon),
      boundingBox: { south, west, north, east },
    };
  }

  async discover(criteria: DiscoveryCriteria, geo: GeoArea): Promise<DiscoveredBusiness[]> {
    const category = CATEGORY_BY_ID.get(criteria.category);
    if (!category) {
      throw new AppError(400, 'VALIDATION_ERROR', `Unknown business category: ${criteria.category}`);
    }

    const { south, west, north, east } = geo.boundingBox;
    const bbox = `${south},${west},${north},${east}`;

    // Both nodes and ways: a small shop is usually a point, a mall or hotel is
    // usually a building outline. `center` gives ways a usable coordinate.
    const statements = category.selectors
      .flatMap((selector) => [`node${selector}(${bbox});`, `way${selector}(${bbox});`])
      .join('\n  ');

    // `meta` carries the last-edited timestamp, which the freshness factor uses.
    const query = `[out:json][timeout:50];\n(\n  ${statements}\n);\nout center meta ${criteria.limit};`;

    const elements = await this.queryOverpass(query);

    return elements
      .map((element) => this.toBusiness(element, category.id, category.label, geo))
      .filter((b): b is DiscoveredBusiness => b !== null);
  }

  /** Tries each mirror in turn; only a failure on every one surfaces an error. */
  private async queryOverpass(query: string): Promise<OverpassElement[]> {
    let lastError: unknown;

    for (const mirror of OVERPASS_MIRRORS) {
      try {
        const response = await fetchJson<{ elements: OverpassElement[] }>(
          mirror,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({ data: query }).toString(),
          },
          60000
        );
        return response.elements ?? [];
      } catch (error) {
        lastError = error;
      }
    }

    throw lastError instanceof AppError
      ? lastError
      : new AppError(
          503,
          'INTERNAL_ERROR',
          'Every map data mirror is busy right now. Wait a moment and search again.'
        );
  }

  private toBusiness(
    element: OverpassElement,
    categoryId: string,
    categoryLabel: string,
    geo: GeoArea
  ): DiscoveredBusiness | null {
    const tags = element.tags ?? {};
    const name = pickTag(tags, ['name', 'name:en', 'brand']);

    // An unnamed point is not a lead — there is nobody to contact.
    if (!name) return null;

    const latitude = element.lat ?? element.center?.lat;
    const longitude = element.lon ?? element.center?.lon;
    if (typeof latitude !== 'number' || typeof longitude !== 'number') return null;

    return {
      externalId: `osm:${element.type}/${element.id}`,
      source: this.name,
      name,
      category: categoryId,
      categoryLabel,
      address: buildAddress(tags),
      city: tags['addr:city'] ?? geo.city,
      area: tags['addr:suburb'] ?? tags['addr:neighbourhood'] ?? '',
      country: geo.country,
      countryCode: geo.countryCode,
      currency: currencyForCountry(geo.countryCode).code,
      latitude,
      longitude,
      phone: pickTag(tags, ['phone', 'contact:phone', 'contact:mobile', 'mobile']),
      email: pickTag(tags, ['email', 'contact:email']),
      operator: pickTag(tags, ['operator', 'contact:person']),
      website: pickTag(tags, ['website', 'contact:website', 'url', 'website:menu']),
      facebook: normaliseSocial(
        pickTag(tags, ['contact:facebook', 'facebook']),
        'facebook.com'
      ),
      instagram: normaliseSocial(
        pickTag(tags, ['contact:instagram', 'instagram']),
        'instagram.com'
      ),
      openingHours: pickTag(tags, ['opening_hours']),
      cuisine: pickTag(tags, ['cuisine']),
      brand: pickTag(tags, ['brand']),
      rawTags: tags,
      sourceUpdatedAt: element.timestamp ? new Date(element.timestamp) : null,
    };
  }
}
