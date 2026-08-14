// ─── Service and gap catalogue ────────────────────────────────────────────────
//
// This is what makes ClientRadar work for a freelancer rather than only for a
// web agency. Two tables:
//
//   SERVICE_CATALOGUE — everything a provider can sell, and which kinds of
//                       business plausibly buy it.
//   GAP_DEFINITIONS   — something a business appears to be missing, and which
//                       services close it.
//
// A provider's services intersect the gaps a business has; the overlap is the
// pitch. Because the two tables are separate, adding a trade — resin art, say —
// means adding a service and pointing it at existing gaps, with no change to
// scoring, discovery or the API.
//
// Earlier versions listed only digital services. The effect was that a
// cardboard-craft maker or a portrait photographer had nothing to map onto,
// fell through to a generic digital service, and was shown leads that suited a
// web developer. Gaps here deliberately cover physical and brand presence too.

export type ServiceGroup =
  | 'web'
  | 'content'
  | 'design'
  | 'craft'
  | 'photo'
  | 'marketing'
  | 'consulting';

export interface ServiceDefinition {
  id: string;
  label: string;
  group: ServiceGroup;
  /**
   * Business categories that plausibly buy this. Used to suggest where to
   * search, so a craft maker is pointed at boutiques and bakeries rather than
   * being left to guess.
   */
  clientCategories: string[];
}

/** Categories that sell physical goods and therefore buy packaging and display. */
const RETAIL_LIKE = ['retail', 'bakery', 'jewellery', 'supermarket', 'cafe', 'gift'];

/**
 * Online creators. Listed as clients for the trades that actually sell to them —
 * a video editor's customer is a channel, not a wedding hall, and offering only
 * physical venues made the tool look broken for those trades.
 */
const CREATOR_CLIENTS = [
  'creator_food',
  'creator_travel',
  'creator_fitness',
  'creator_beauty',
  'creator_tech',
  'creator_education',
  'creator_gaming',
  'creator_music',
  'creator_comedy',
  'creator_business',
];

/** Categories with a walk-in space that customers spend time in. */
const VENUE_LIKE = ['restaurant', 'cafe', 'salon', 'hotel', 'gym', 'events', 'healthcare'];

/** Categories with client-facing staff who need to look presentable in photos. */
const STAFFED = ['salon', 'gym', 'healthcare', 'hotel', 'real_estate', 'education'];

export const SERVICE_CATALOGUE: ServiceDefinition[] = [
  // ── Web and product ────────────────────────────────────────────────────────
  { id: 'website_dev', label: 'Website development', group: 'web', clientCategories: [] },
  { id: 'landing_page', label: 'Landing pages', group: 'web', clientCategories: [] },
  { id: 'ecommerce', label: 'Online store', group: 'web', clientCategories: RETAIL_LIKE },
  { id: 'mobile_app', label: 'Mobile apps', group: 'web', clientCategories: [] },
  { id: 'ui_ux', label: 'UI / UX design', group: 'web', clientCategories: [] },
  { id: 'online_menu', label: 'Online menu', group: 'web', clientCategories: ['restaurant', 'cafe', 'bakery', 'fast_food'] },
  { id: 'booking_system', label: 'Booking system', group: 'web', clientCategories: ['salon', 'gym', 'hotel', 'healthcare', 'events', 'travel'] },
  { id: 'whatsapp_ordering', label: 'WhatsApp ordering', group: 'web', clientCategories: ['restaurant', 'cafe', 'bakery', 'supermarket'] },

  // ── Photography and film ───────────────────────────────────────────────────
  { id: 'photography', label: 'Photography', group: 'photo', clientCategories: [...VENUE_LIKE, ...CREATOR_CLIENTS] },
  { id: 'portrait_photography', label: 'Portrait & headshots', group: 'photo', clientCategories: STAFFED },
  { id: 'product_photos', label: 'Product photography', group: 'photo', clientCategories: RETAIL_LIKE },
  { id: 'food_photography', label: 'Food photography', group: 'photo', clientCategories: ['restaurant', 'cafe', 'bakery', 'fast_food'] },
  { id: 'event_photography', label: 'Event photography', group: 'photo', clientCategories: ['events', 'hotel', 'education'] },
  { id: 'interior_photography', label: 'Interior photography', group: 'photo', clientCategories: ['hotel', 'real_estate', 'restaurant', 'salon'] },
  { id: 'video_editing', label: 'Video editing', group: 'photo', clientCategories: [...VENUE_LIKE, ...CREATOR_CLIENTS] },
  { id: 'reels_production', label: 'Reels & short video', group: 'photo', clientCategories: [...VENUE_LIKE, ...CREATOR_CLIENTS] },
  { id: 'drone', label: 'Drone / aerial', group: 'photo', clientCategories: ['real_estate', 'hotel', 'events'] },

  // ── Design and brand ───────────────────────────────────────────────────────
  { id: 'branding', label: 'Brand identity', group: 'design', clientCategories: [] },
  { id: 'logo_design', label: 'Logo design', group: 'design', clientCategories: [] },
  { id: 'print_design', label: 'Print & collateral', group: 'design', clientCategories: [] },
  { id: 'packaging_design', label: 'Packaging design', group: 'design', clientCategories: RETAIL_LIKE },
  { id: 'menu_design', label: 'Menu design', group: 'design', clientCategories: ['restaurant', 'cafe', 'bakery'] },
  { id: 'signage', label: 'Signage & storefront', group: 'design', clientCategories: [...VENUE_LIKE, ...RETAIL_LIKE] },
  { id: 'illustration', label: 'Illustration', group: 'design', clientCategories: [...VENUE_LIKE, ...RETAIL_LIKE] },
  { id: 'calligraphy', label: 'Calligraphy & lettering', group: 'design', clientCategories: ['cafe', 'events', 'gift', 'jewellery'] },

  // ── Handmade, craft and physical goods ─────────────────────────────────────
  // The clients here are businesses that need a physical object made, not a
  // digital gap filled. Modelling them properly is the whole point of this
  // table existing.
  { id: 'handmade_goods', label: 'Handmade goods', group: 'craft', clientCategories: RETAIL_LIKE },
  { id: 'cardboard_craft', label: 'Cardboard & paper craft', group: 'craft', clientCategories: [...RETAIL_LIKE, 'events'] },
  { id: 'resin_art', label: 'Resin art', group: 'craft', clientCategories: [...VENUE_LIKE, 'gift', 'jewellery'] },
  { id: 'custom_decor', label: 'Custom decor', group: 'craft', clientCategories: VENUE_LIKE },
  { id: 'murals', label: 'Murals & wall art', group: 'craft', clientCategories: VENUE_LIKE },
  { id: 'framing', label: 'Framing & wall pieces', group: 'craft', clientCategories: [...VENUE_LIKE, 'real_estate'] },
  { id: 'merchandise', label: 'Merchandise', group: 'craft', clientCategories: ['cafe', 'gym', 'hotel', 'events', 'education'] },
  { id: 'gifting', label: 'Gifting & hampers', group: 'craft', clientCategories: [...RETAIL_LIKE, 'hotel', 'events'] },
  { id: 'uniforms', label: 'Uniforms & workwear', group: 'craft', clientCategories: STAFFED },
  { id: 'interior_styling', label: 'Interior styling', group: 'craft', clientCategories: VENUE_LIKE },

  // ── Marketing and words ────────────────────────────────────────────────────
  { id: 'social_media', label: 'Social media management', group: 'marketing', clientCategories: [...VENUE_LIKE, ...CREATOR_CLIENTS] },
  { id: 'content_writing', label: 'Content writing', group: 'content', clientCategories: [...VENUE_LIKE, ...CREATOR_CLIENTS] },
  { id: 'seo', label: 'SEO', group: 'marketing', clientCategories: [] },
  { id: 'google_ads', label: 'Paid ads', group: 'marketing', clientCategories: [] },
  { id: 'email_marketing', label: 'Email marketing', group: 'marketing', clientCategories: [] },

  // ── Advisory ───────────────────────────────────────────────────────────────
  { id: 'business_consulting', label: 'Business consulting', group: 'consulting', clientCategories: [] },
  { id: 'digital_strategy', label: 'Digital strategy', group: 'consulting', clientCategories: [] },
];

export const SERVICE_BY_ID = new Map(SERVICE_CATALOGUE.map((s) => [s.id, s]));

/** Imported lazily as a plain list to avoid a cycle with the creator registry. */
const CREATOR_CATEGORY_IDS = [
  'creator_food',
  'creator_travel',
  'creator_fitness',
  'creator_beauty',
  'creator_tech',
  'creator_education',
  'creator_gaming',
  'creator_music',
  'creator_comedy',
  'creator_business',
];

export interface GapDefinition {
  id: string;
  /** Wording is deliberately evidential — "not detected", never "does not have". */
  label: string;
  /** Provider service ids that address this gap. */
  services: string[];
  /** Relative commercial weight, used to rank which gap to lead with. */
  weight: number;
  /** Category ids this gap only applies to. Empty means all categories. */
  onlyCategories?: string[];
}

export const GAP_DEFINITIONS: GapDefinition[] = [
  {
    id: 'website',
    label: 'No official website detected',
    services: ['website_dev', 'landing_page', 'ui_ux', 'seo', 'ecommerce', 'digital_strategy'],
    weight: 10,
  },
  {
    id: 'online_ordering',
    label: 'No online ordering or delivery link detected',
    services: ['online_menu', 'whatsapp_ordering', 'ecommerce', 'website_dev', 'mobile_app'],
    weight: 9,
    onlyCategories: ['restaurant', 'cafe', 'bakery', 'fast_food', 'supermarket'],
  },
  {
    id: 'booking',
    label: 'No booking or appointment system detected',
    services: ['booking_system', 'website_dev', 'mobile_app', 'digital_strategy'],
    weight: 9,
    onlyCategories: ['salon', 'gym', 'hotel', 'healthcare', 'education', 'events', 'travel'],
  },
  {
    id: 'social_presence',
    label: 'No social media presence detected',
    services: ['social_media', 'content_writing', 'branding', 'video_editing', 'reels_production', 'photography'],
    weight: 8,
  },
  {
    id: 'instagram',
    label: 'No Instagram profile detected',
    services: ['social_media', 'photography', 'product_photos', 'reels_production', 'video_editing'],
    weight: 6,
  },
  {
    id: 'photos',
    label: 'No business photography detected',
    services: [
      'photography',
      'product_photos',
      'food_photography',
      'interior_photography',
      'event_photography',
      'drone',
      'video_editing',
      'reels_production',
    ],
    weight: 7,
  },
  {
    id: 'staff_presentation',
    label: 'No team or staff imagery detected',
    services: ['portrait_photography', 'photography', 'uniforms', 'branding'],
    weight: 6,
    onlyCategories: STAFFED,
  },
  {
    id: 'branding',
    label: 'No consistent brand identity detected',
    services: ['branding', 'logo_design', 'print_design', 'signage', 'illustration', 'calligraphy', 'ui_ux'],
    weight: 6,
  },
  {
    id: 'packaging',
    label: 'Sells physical goods with no packaging or product presentation detected',
    services: ['packaging_design', 'print_design', 'handmade_goods', 'cardboard_craft', 'product_photos', 'branding', 'gifting'],
    weight: 7,
    onlyCategories: RETAIL_LIKE,
  },
  {
    id: 'menu_presentation',
    label: 'No published menu or food imagery detected',
    services: ['menu_design', 'print_design', 'food_photography', 'illustration', 'online_menu'],
    weight: 7,
    onlyCategories: ['restaurant', 'cafe', 'bakery', 'fast_food'],
  },
  {
    id: 'interior_presence',
    label: 'Customer-facing space with no interior or decor presence detected',
    services: ['custom_decor', 'resin_art', 'murals', 'interior_styling', 'framing', 'signage', 'interior_photography'],
    weight: 6,
    onlyCategories: VENUE_LIKE,
  },
  {
    id: 'merchandise',
    label: 'Established venue with no branded merchandise detected',
    services: ['merchandise', 'handmade_goods', 'cardboard_craft', 'gifting', 'print_design', 'branding'],
    weight: 5,
    onlyCategories: ['cafe', 'gym', 'hotel', 'events', 'education'],
  },
  // ── Creator gaps ───────────────────────────────────────────────────────────
  // Only ever apply to channels, which is enforced by the creator category ids
  // in onlyCategories. These are what a video editor or designer actually sells
  // to a small channel.
  {
    id: 'creator_low_output',
    label: 'Publishes rarely for the size of the audience — editing capacity is the usual bottleneck',
    services: ['video_editing', 'reels_production', 'content_writing'],
    weight: 10,
    onlyCategories: CREATOR_CATEGORY_IDS,
  },
  {
    id: 'creator_no_branding',
    label: 'No channel banner or visual identity detected',
    services: ['branding', 'logo_design', 'illustration', 'ui_ux'],
    weight: 8,
    onlyCategories: CREATOR_CATEGORY_IDS,
  },
  {
    id: 'creator_no_website',
    label: 'No website of their own — audience has nowhere to go but the platform',
    services: ['website_dev', 'landing_page', 'ecommerce', 'merchandise'],
    weight: 8,
    onlyCategories: CREATOR_CATEGORY_IDS,
  },
  {
    id: 'creator_no_shorts',
    label: 'No short-form output detected alongside long-form video',
    services: ['reels_production', 'video_editing'],
    weight: 7,
    onlyCategories: CREATOR_CATEGORY_IDS,
  },
  {
    id: 'creator_thin_about',
    label: 'Channel description is thin, weakening discovery and sponsor enquiries',
    services: ['content_writing', 'seo', 'digital_strategy'],
    weight: 5,
    onlyCategories: CREATOR_CATEGORY_IDS,
  },
  {
    id: 'creator_no_merch',
    label: 'Established audience with no merchandise or product line detected',
    services: ['merchandise', 'handmade_goods', 'print_design', 'packaging_design', 'ecommerce'],
    weight: 6,
    onlyCategories: CREATOR_CATEGORY_IDS,
  },
  {
    id: 'email',
    label: 'No business email address detected',
    services: ['email_marketing', 'digital_strategy', 'business_consulting'],
    weight: 4,
  },
  {
    id: 'opening_hours',
    label: 'No opening hours published',
    services: ['content_writing', 'digital_strategy', 'seo'],
    weight: 3,
  },
  {
    id: 'discoverability',
    label: 'Listing carries almost no detail, limiting search visibility',
    services: ['seo', 'google_ads', 'content_writing', 'digital_strategy'],
    weight: 5,
  },
];

export const GAP_BY_ID = new Map(GAP_DEFINITIONS.map((g) => [g.id, g]));

/** Every service id the catalogue knows how to sell against. */
export const KNOWN_SERVICES = SERVICE_CATALOGUE.map((s) => s.id);

/**
 * Business categories worth searching for a given set of services, most
 * relevant first. Services with an empty `clientCategories` sell to everyone
 * and so contribute no preference.
 */
export function suggestedCategoriesFor(services: string[]): string[] {
  const score = new Map<string, number>();

  for (const id of services) {
    for (const category of SERVICE_BY_ID.get(id)?.clientCategories ?? []) {
      score.set(category, (score.get(category) ?? 0) + 1);
    }
  }

  return [...score.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([category]) => category);
}
