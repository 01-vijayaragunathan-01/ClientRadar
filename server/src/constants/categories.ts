// ─── Business categories ──────────────────────────────────────────────────────
// Maps the plain-language categories a provider picks onto OpenStreetMap tag
// selectors. Keeping the mapping here means the discovery provider never has to
// know what a "salon" is, and swapping OSM for another data source later only
// requires a new selector column.

export interface BusinessCategory {
  id: string;
  label: string;
  /** OSM tag selectors, e.g. `["amenity"="restaurant"]`. Any match qualifies. */
  selectors: string[];
  /** Rough project value in INR a provider might quote this kind of business. */
  typicalProjectValue: number;
}

export const BUSINESS_CATEGORIES: BusinessCategory[] = [
  {
    id: 'restaurant',
    label: 'Restaurants',
    selectors: ['["amenity"="restaurant"]'],
    typicalProjectValue: 40000,
  },
  {
    id: 'cafe',
    label: 'Cafés',
    selectors: ['["amenity"="cafe"]'],
    typicalProjectValue: 30000,
  },
  {
    id: 'bakery',
    label: 'Bakeries',
    selectors: ['["shop"="bakery"]', '["shop"="confectionery"]'],
    typicalProjectValue: 25000,
  },
  {
    id: 'fast_food',
    label: 'Fast food',
    selectors: ['["amenity"="fast_food"]'],
    typicalProjectValue: 28000,
  },
  {
    id: 'salon',
    label: 'Salons & spas',
    selectors: ['["shop"="hairdresser"]', '["shop"="beauty"]', '["leisure"="spa"]'],
    typicalProjectValue: 30000,
  },
  {
    id: 'gym',
    label: 'Gyms & fitness',
    selectors: ['["leisure"="fitness_centre"]', '["shop"="sports"]'],
    typicalProjectValue: 45000,
  },
  {
    id: 'hotel',
    label: 'Hotels & stays',
    selectors: ['["tourism"="hotel"]', '["tourism"="guest_house"]'],
    typicalProjectValue: 70000,
  },
  {
    id: 'retail',
    label: 'Retail shops',
    selectors: ['["shop"="clothes"]', '["shop"="shoes"]', '["shop"="gift"]', '["shop"="furniture"]'],
    typicalProjectValue: 35000,
  },
  {
    id: 'supermarket',
    label: 'Supermarkets & grocery',
    selectors: ['["shop"="supermarket"]', '["shop"="convenience"]', '["shop"="greengrocer"]'],
    typicalProjectValue: 35000,
  },
  {
    id: 'jewellery',
    label: 'Jewellery',
    selectors: ['["shop"="jewelry"]'],
    typicalProjectValue: 60000,
  },
  {
    id: 'healthcare',
    label: 'Clinics & healthcare',
    selectors: ['["amenity"="clinic"]', '["amenity"="doctors"]', '["amenity"="dentist"]'],
    typicalProjectValue: 55000,
  },
  {
    id: 'pharmacy',
    label: 'Pharmacies',
    selectors: ['["amenity"="pharmacy"]'],
    typicalProjectValue: 25000,
  },
  {
    id: 'education',
    label: 'Schools & coaching',
    selectors: ['["amenity"="school"]', '["amenity"="college"]', '["office"="educational_institution"]'],
    typicalProjectValue: 50000,
  },
  {
    id: 'real_estate',
    label: 'Real estate',
    selectors: ['["office"="estate_agent"]'],
    typicalProjectValue: 60000,
  },
  {
    id: 'automotive',
    label: 'Automotive',
    selectors: ['["shop"="car_repair"]', '["shop"="car"]', '["shop"="motorcycle"]'],
    typicalProjectValue: 35000,
  },
  {
    id: 'photography',
    label: 'Photo studios',
    selectors: ['["shop"="photo"]', '["craft"="photographer"]'],
    typicalProjectValue: 30000,
  },
  {
    id: 'events',
    label: 'Event venues',
    selectors: ['["amenity"="events_venue"]', '["amenity"="community_centre"]'],
    typicalProjectValue: 55000,
  },
  {
    id: 'travel',
    label: 'Travel agents',
    selectors: ['["shop"="travel_agency"]'],
    typicalProjectValue: 40000,
  },
];

export const CATEGORY_BY_ID = new Map(BUSINESS_CATEGORIES.map((c) => [c.id, c]));

export function isValidCategory(id: string): boolean {
  return CATEGORY_BY_ID.has(id);
}
