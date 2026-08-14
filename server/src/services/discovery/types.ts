// ─── Business discovery contract ──────────────────────────────────────────────
// The rest of the application talks to this interface only. Swapping
// OpenStreetMap for a commercial provider later means writing one new class,
// not touching analysis, matching or the API layer.

export interface DiscoveryCriteria {
  /** Free-text place name, e.g. "Madurai" or "T. Nagar, Chennai". */
  area: string;
  /** Category id from the category registry. */
  category: string;
  /** Upper bound on how many raw businesses to pull from upstream. */
  limit: number;
}

/** A business as returned by a provider, before any scoring is applied. */
export interface DiscoveredBusiness {
  externalId: string;
  source: string;
  name: string;
  category: string;
  categoryLabel: string;
  address: string;
  city: string;
  area: string;
  country: string;
  countryCode: string;
  currency: string;
  /** Null for entities with no physical location, such as online creators. */
  latitude: number | null;
  longitude: number | null;
  /** Followers or subscribers, where the source publishes a count. */
  audienceSize?: number | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  /**
   * The operating company or named contact, where the map data records one.
   * Map data does not carry personal owner names, so this is often null — it is
   * never inferred or guessed.
   */
  operator: string | null;
  facebook: string | null;
  instagram: string | null;
  openingHours: string | null;
  cuisine: string | null;
  brand: string | null;
  rawTags: Record<string, string>;
  sourceUpdatedAt: Date | null;
}

export interface GeoArea {
  displayName: string;
  city: string;
  country: string;
  /** ISO 3166-1 alpha-2, lowercase. Drives currency and the India filter. */
  countryCode: string;
  latitude: number;
  longitude: number;
  boundingBox: { south: number; west: number; north: number; east: number };
}

export interface BusinessDiscoveryProvider {
  readonly name: string;
  resolveArea(area: string): Promise<GeoArea | null>;
  discover(criteria: DiscoveryCriteria, geo: GeoArea): Promise<DiscoveredBusiness[]>;
}
