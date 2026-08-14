// ─── Landing page content ─────────────────────────────────────────────────────
// Kept out of the page component so copy can be edited without touching layout.

export interface HeroSlide {
  id: string;
  eyebrow: string;
  /** Rendered as three masked lines; the middle word is set in the serif face. */
  headline: [string, string, string];
  /** Word inside the second line that is emphasised. */
  emphasis?: string;
  body: string;
  primaryCta: string;
  secondaryCta: string;
  /** Anchor the secondary CTA scrolls to. */
  secondaryTarget: string;
  image: string;
  caption: string;
}

export const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'overview',
    eyebrow: 'Opportunity intelligence for service providers',
    headline: ['Find businesses', 'that need what', 'you offer.'],
    emphasis: 'need',
    body: 'Tell ClientRadar what you do. It finds businesses that may need your services, then shows you the evidence behind every match — so you know what to say before you reach out.',
    primaryCta: 'Start finding opportunities',
    secondaryCta: 'See how scoring works',
    secondaryTarget: 'scoring',
    image: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=1800&h=1200&fit=crop',
    caption: 'Chennai · 2,400 businesses in the seed dataset',
  },
  {
    id: 'restaurants',
    eyebrow: 'Restaurants and cafés',
    headline: ['Kitchens full.', 'Websites', 'nowhere.'],
    emphasis: 'Websites',
    body: 'Hundreds of high-footfall restaurants have a Google listing, a thousand reviews, and no site of their own. For a web developer, that gap is the whole pitch.',
    primaryCta: 'See restaurant gaps',
    secondaryCta: 'How signals are read',
    secondaryTarget: 'signals',
    image: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=1800&h=1200&fit=crop',
    caption: 'Restaurant · no website detected · 1,127 reviews',
  },
  {
    id: 'salons',
    eyebrow: 'Salons and studios',
    headline: ['Bookings still', 'taken over', 'the phone.'],
    emphasis: 'taken',
    body: 'A salon turning away calls during a cut is a booking system waiting to be sold. ClientRadar surfaces the ones where no booking flow was detected at all.',
    primaryCta: 'See booking opportunities',
    secondaryCta: 'How scoring works',
    secondaryTarget: 'scoring',
    image: 'https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?w=1800&h=1200&fit=crop',
    caption: 'Salon · no booking system detected · 4.6 stars',
  },
  {
    id: 'retail',
    eyebrow: 'Retail and local commerce',
    headline: ['Shelves online', 'is a project', 'nobody sold.'],
    emphasis: 'online',
    body: 'Local retailers with strong reviews and no storefront on the web are the least contested work on the list — and the easiest brief to write.',
    primaryCta: 'See retail opportunities',
    secondaryCta: 'Who it’s for',
    secondaryTarget: 'professionals',
    image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=1800&h=1200&fit=crop',
    caption: 'Retail · no online ordering detected · low competition',
  },
];

export interface MarqueeBusiness {
  name: string;
  type: string;
  img: string;
}

/** Photography is rendered grayscale throughout, so these are chosen for tonal contrast. */
export const MARQUEE_BUSINESSES: MarqueeBusiness[] = [
  { name: 'Murugan Idli Shop', type: 'Restaurant · T. Nagar', img: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=160&h=160&fit=crop' },
  { name: 'The Brew Room', type: 'Cafe · Besant Nagar', img: 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=160&h=160&fit=crop' },
  { name: 'Spice Garden', type: 'Restaurant · Anna Nagar', img: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=160&h=160&fit=crop' },
  { name: 'Urban Cuts', type: 'Salon · Adyar', img: 'https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?w=160&h=160&fit=crop' },
  { name: 'FreshMart Grocery', type: 'Retail · Velachery', img: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=160&h=160&fit=crop' },
  { name: 'Chennai Bakes', type: 'Bakery · Mylapore', img: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=160&h=160&fit=crop' },
  { name: 'Namma Fitness', type: 'Gym · Porur', img: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=160&h=160&fit=crop' },
  { name: 'Coastal Stays', type: 'Hotel · ECR', img: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=160&h=160&fit=crop' },
  { name: 'Studio Ninety', type: 'Photography · Nungambakkam', img: 'https://images.unsplash.com/photo-1452587925148-ce544e77e70d?w=160&h=160&fit=crop' },
  { name: 'Green Leaf Clinic', type: 'Healthcare · Guindy', img: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=160&h=160&fit=crop' },
];

export interface SectorPanel {
  id: string;
  index: string;
  sector: string;
  image: string;
  count: string;
  headline: string;
  body: string;
  commonGaps: string[];
}

/** Panels for the pinned horizontal scroll section. */
export const SECTOR_PANELS: SectorPanel[] = [
  {
    id: 'restaurants',
    index: '01',
    sector: 'Restaurants',
    image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1000&h=1200&fit=crop',
    count: '612 businesses',
    headline: 'High footfall, thin digital presence',
    body: 'The most consistent pattern in the dataset: strong review counts paired with no site, no menu and no ordering path.',
    commonGaps: ['Website', 'Online menu', 'Online ordering', 'Table booking'],
  },
  {
    id: 'cafes',
    index: '02',
    sector: 'Cafés',
    image: 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=1000&h=1200&fit=crop',
    count: '288 businesses',
    headline: 'Instagram-first, everything else missing',
    body: 'Cafés almost always have social reach. What they lack is anything that turns that reach into an order.',
    commonGaps: ['Website', 'Online menu', 'WhatsApp ordering'],
  },
  {
    id: 'salons',
    index: '03',
    sector: 'Salons and spas',
    image: 'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=1000&h=1200&fit=crop',
    count: '341 businesses',
    headline: 'Appointments handled by phone',
    body: 'Booking is the single most common detected gap in this sector, and the easiest engagement to scope.',
    commonGaps: ['Booking system', 'Website', 'Instagram'],
  },
  {
    id: 'gyms',
    index: '04',
    sector: 'Gyms and fitness',
    image: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=1000&h=1200&fit=crop',
    count: '196 businesses',
    headline: 'Memberships sold in person',
    body: 'Class schedules, trial sign-ups and membership pages are absent far more often than owners expect.',
    commonGaps: ['Website', 'Booking system', 'Content'],
  },
  {
    id: 'retail',
    index: '05',
    sector: 'Retail',
    image: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1000&h=1200&fit=crop',
    count: '423 businesses',
    headline: 'The least contested work on the list',
    body: 'Local retail has the lowest competition scores in the dataset — fewer providers are visibly working this sector.',
    commonGaps: ['Website', 'Online ordering', 'Product photography'],
  },
];

export interface Step {
  index: string;
  title: string;
  body: string;
  detail: string;
}

export const STEPS: Step[] = [
  {
    index: '01',
    title: 'Describe what you do',
    body: 'Write it the way you would explain it to a friend. No dropdowns to fight with, no taxonomy to learn.',
    detail: '“I build websites for restaurants and cafes in Chennai, ₹20k–₹60k.”',
  },
  {
    index: '02',
    title: 'AI structures your profile',
    body: 'A language model turns that paragraph into services, industries, budget and service area — then hands control back to you to correct anything it got wrong.',
    detail: 'services · industries · budget · location · radius',
  },
  {
    index: '03',
    title: 'Businesses are analysed',
    body: 'Each candidate business is checked against publicly available signals: website, listing, social presence, ordering, booking, messaging.',
    detail: 'detected · not detected · unknown',
  },
  {
    index: '04',
    title: 'A deterministic engine ranks them',
    body: 'Scoring is arithmetic, not a language model. The same inputs always produce the same score, and every point is traceable to a rule.',
    detail: 'six weighted factors · one reproducible number',
  },
];

export interface ScoreFactor {
  label: string;
  weight: number;
  value: number;
  note: string;
}

/**
 * Worked example used on the landing page. The weighted contributions sum to
 * exactly 91.35, which is the score shown on the example opportunity card.
 */
export const SCORE_FACTORS: ScoreFactor[] = [
  { label: 'Industry fit', weight: 25, value: 100, note: 'Restaurant is a stated target industry' },
  { label: 'Service gap fit', weight: 25, value: 92, note: 'Three of your services map to detected gaps' },
  { label: 'Location fit', weight: 15, value: 88, note: '6 km from your base, inside a 25 km radius' },
  { label: 'Budget fit', weight: 15, value: 85, note: 'Estimated project range overlaps ₹20k–₹60k' },
  { label: 'Opportunity size', weight: 10, value: 82, note: '1,127 reviews indicates sustained footfall' },
  { label: 'Freshness', weight: 10, value: 92, note: 'Listing data refreshed within the last week' },
];

export const METRICS = [
  { value: 2400, suffix: '+', label: 'Businesses in the seed dataset' },
  { value: 6, suffix: '', label: 'Weighted factors behind every score' },
  { value: 0, suffix: '', label: 'LLM calls used to compute a score' },
  { value: 100, suffix: '%', label: 'Reproducible — same inputs, same result' },
];

export const PROFESSIONALS = [
  'Web developers',
  'Graphic designers',
  'Photographers',
  'Video editors',
  'Social media managers',
  'Content writers',
  'Marketing agencies',
  'Consultants',
];

export interface PresenceSignal {
  label: string;
  status: 'detected' | 'not_detected' | 'unknown';
}

export const EXAMPLE_SIGNALS: PresenceSignal[] = [
  { label: 'Google Business listing', status: 'detected' },
  { label: 'Official website', status: 'not_detected' },
  { label: 'Instagram', status: 'detected' },
  { label: 'Online menu', status: 'not_detected' },
  { label: 'Online ordering', status: 'not_detected' },
  { label: 'Table booking', status: 'not_detected' },
  { label: 'WhatsApp Business', status: 'detected' },
  { label: 'Facebook page', status: 'unknown' },
];
