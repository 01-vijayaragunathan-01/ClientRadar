// ─── Lead types ───────────────────────────────────────────────────────────────
// Mirrors the API response shape from GET/POST /api/leads.

export type LeadStatus =
  | 'new'
  | 'saved'
  | 'contacted'
  | 'interested'
  | 'not_interested'
  | 'converted';

export type Region = 'india' | 'international';

export interface DetectedNeed {
  id: string;
  label: string;
}

export interface LeadBusiness {
  id: string;
  externalId: string;
  name: string;
  category: string;
  categoryLabel: string;
  address: string;
  city: string;
  area: string;
  country: string;
  countryCode: string;
  currency: string;
  latitude: number;
  longitude: number;
  phone: string | null;
  email: string | null;
  website: string | null;
  /** Operating company where recorded. Map data holds no personal owner names. */
  operator: string | null;
  facebook: string | null;
  instagram: string | null;
  openingHours: string | null;
  cuisine: string | null;
  websiteStatus: string | null;
  websiteIssues: DetectedNeed[];
  mapUrl: string;
  sourceUpdatedAt: string | null;
}

export interface LeadBreakdown {
  industryFit: number;
  serviceGapFit: number;
  locationFit: number;
  budgetFit: number;
  opportunitySize: number;
  freshness: number;
  competition: number;
}

export type ChannelKind = 'phone' | 'email' | 'website' | 'social' | 'lookup' | 'map';

export interface ContactChannel {
  kind: ChannelKind;
  label: string;
  value: string;
  url: string;
  /** True when it reaches the business directly; false when it is a search. */
  direct: boolean;
  source: 'listing' | 'website' | 'derived';
}

export interface Niche {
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

export interface Lead {
  id: string;
  score: number;
  nicheId: string | null;
  contactChannels: ContactChannel[];
  /** False when the only routes are lookups, so the UI can say so plainly. */
  hasDirectContact: boolean;
  status: LeadStatus;
  notes: string;
  distanceKm: number;
  competitionLevel: 'low' | 'medium' | 'high';
  searchArea: string;
  searchCategory: string;
  createdAt: string;
  breakdown: LeadBreakdown;
  detectedNeeds: DetectedNeed[];
  reasons: string[];
  services: string[];
  business: LeadBusiness;
}

export interface DiscoverySummary {
  requested: number;
  scanned: number;
  alreadySeen: number;
  noMatchingService: number;
  created: number;
  area: string;
  category: string;
  competitionLevel: string;
}

export interface Pagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface BusinessCategoryOption {
  id: string;
  label: string;
}

/** Shorter alias used across the lead pages. */
export type BusinessCategory = BusinessCategoryOption;

export interface ProviderTargetingProfile {
  professionalType: string;
  description: string;
  services: string[];
  targetIndustries: string[];
  city: string;
  radiusKm: number;
  budgetMin: number;
  budgetMax: number;
  /** False when no services are set — discovery cannot match anything yet. */
  isReady: boolean;
}

export interface ParsedProfile {
  professionalType: string;
  services: string[];
  targetIndustries: string[];
  budget: { min: number; max: number };
  location: { city: string; radiusKm: number };
  summary?: string;
}

export interface ParseProfileResponse {
  profile: ParsedProfile;
  /** "ai" when the language model answered, "fallback" when it did not. */
  source: 'ai' | 'fallback';
  warning: string | null;
  aiConfigured: boolean;
}
