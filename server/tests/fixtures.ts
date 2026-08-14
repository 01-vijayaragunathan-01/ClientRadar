// ─── Test fixtures ────────────────────────────────────────────────────────────
// Builders rather than fixed constants: every test starts from a known-good
// object and overrides only the field under test, so an assertion failure points
// at the thing that changed instead of at unrelated setup drift.

import type { DiscoveredBusiness } from '../src/services/discovery/types';
import type { MarketContext, ProviderContext } from '../src/services/matching/matching.engine';

/** Chennai city centre — the reference point for distance assertions. */
export const CHENNAI = { latitude: 13.0827, longitude: 80.2707 };

export function makeBusiness(overrides: Partial<DiscoveredBusiness> = {}): DiscoveredBusiness {
  return {
    externalId: 'osm:node/1001',
    source: 'openstreetmap',
    name: 'Test Restaurant',
    category: 'restaurant',
    categoryLabel: 'Restaurants',
    address: '1 Test Street, Chennai',
    city: 'Chennai',
    area: '',
    country: 'India',
    countryCode: 'in',
    currency: 'INR',
    latitude: CHENNAI.latitude,
    longitude: CHENNAI.longitude,
    phone: null,
    email: null,
    website: null,
    operator: null,
    facebook: null,
    instagram: null,
    openingHours: null,
    cuisine: null,
    brand: null,
    rawTags: {},
    sourceUpdatedAt: null,
    ...overrides,
  };
}

/** A web developer in Chennai: the persona most of the scoring tests use. */
export function makeProvider(overrides: Partial<ProviderContext> = {}): ProviderContext {
  return {
    services: ['website_dev', 'online_menu', 'booking_system'],
    targetIndustries: ['restaurant', 'cafe'],
    latitude: CHENNAI.latitude,
    longitude: CHENNAI.longitude,
    radiusKm: 25,
    budgetMin: 20000,
    budgetMax: 60000,
    ...overrides,
  };
}

/** A market where most businesses are still offline — low competition. */
export function makeMarket(overrides: Partial<MarketContext> = {}): MarketContext {
  return {
    totalInArea: 100,
    withWebsiteInArea: 10,
    ...overrides,
  };
}

/**
 * Offsets a coordinate north by a distance in km, for radius-boundary tests.
 * One degree of latitude is ~111.195 km everywhere, so this is accurate enough
 * to place a business a known distance from the provider.
 */
export function kmNorthOf(latitude: number, km: number): number {
  return latitude + km / 111.195;
}
