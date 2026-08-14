// ─── Trade workflows ──────────────────────────────────────────────────────────
// One entry per kind of freelancer. The point of this section is to show that
// the same engine produces a different pipeline for each trade — a video editor
// and a resin artist do not look for the same businesses, or for the same gaps.

export interface TradeWorkflow {
  id: string;
  trade: string;
  image: string;
  /** What they type into ClientRadar, in their own words. */
  says: string;
  /** Which businesses the engine points them at. */
  clients: string;
  /** The gaps that make those businesses worth approaching. */
  looksFor: string[];
  /** Four stages, shown as the pipeline for this trade. */
  workflow: [string, string, string, string];
}

export const TRADE_WORKFLOWS: TradeWorkflow[] = [
  {
    id: 'web',
    trade: 'Web developer',
    image: 'https://images.unsplash.com/photo-1461749280684-dccba630e2f6?w=900&h=1100&fit=crop',
    says: '“I build websites for restaurants and cafés in Chennai.”',
    clients: 'Restaurants, cafés and bakeries with no site of their own',
    looksFor: ['No website detected', 'No online ordering', 'No booking system'],
    workflow: [
      'Describe the work',
      'Engine reads business listings',
      'Flags missing sites and ordering',
      'Ranked list with contact routes',
    ],
  },
  {
    id: 'video',
    trade: 'Video editor',
    image: 'https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?w=900&h=1100&fit=crop',
    says: '“I edit reels and short-form video for small creators.”',
    clients: 'Channels with an audience but a thin publishing rate',
    looksFor: ['Publishes rarely', 'No short-form output', 'No channel branding'],
    workflow: [
      'Describe the work',
      'Engine reads channel statistics',
      'Flags upload rate against audience',
      'Creators who need edit capacity',
    ],
  },
  {
    id: 'resin',
    trade: 'Resin artist',
    image: 'https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=900&h=1100&fit=crop',
    says: '“I make epoxy tabletops and signage for cafés.”',
    clients: 'Venues customers sit in — cafés, salons, hotels',
    looksFor: ['No interior presence', 'No brand identity', 'No signage detected'],
    workflow: [
      'Describe the work',
      'Engine reads venue listings',
      'Flags spaces with no interior shown',
      'Venues open to a commissioned piece',
    ],
  },
  {
    id: 'portrait',
    trade: 'Portrait photographer',
    image: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=900&h=1100&fit=crop',
    says: '“I shoot staff portraits and headshots.”',
    clients: 'Businesses with client-facing teams',
    looksFor: ['No team imagery', 'No business photography', 'No brand identity'],
    workflow: [
      'Describe the work',
      'Engine reads staffed businesses',
      'Flags those with no team imagery',
      'Salons, gyms and clinics to approach',
    ],
  },
  {
    id: 'craft',
    trade: 'Craft maker',
    image: 'https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=900&h=1100&fit=crop',
    says: '“I make cardboard crafts and handmade paper goods.”',
    clients: 'Shops and bakeries selling physical products',
    looksFor: ['No packaging presence', 'No product photography', 'No merchandise'],
    workflow: [
      'Describe the work',
      'Engine reads retail listings',
      'Flags unpresented product lines',
      'Retailers needing packaging and pieces',
    ],
  },
];

/** Steps in the "what this actually does" pipeline section. */
export interface PipelineStage {
  index: string;
  title: string;
  body: string;
  /** Shown as a small monospace tag under the copy. */
  output: string;
}

export const PIPELINE_STAGES: PipelineStage[] = [
  {
    index: '01',
    title: 'You describe your work',
    body: 'One paragraph, in your own words. No dropdowns, no taxonomy, no forms to learn.',
    output: 'free text',
  },
  {
    index: '02',
    title: 'AI turns it into structure',
    body: 'A language model extracts your services, the businesses that buy them, your budget and your area. You confirm it before anything runs.',
    output: 'services · industries · budget · area',
  },
  {
    index: '03',
    title: 'Real businesses are pulled in',
    body: 'Live map data for physical businesses, channel statistics for creators. Never scraped — official, documented APIs.',
    output: 'name · address · contact · signals',
  },
  {
    index: '04',
    title: 'Each one is checked for gaps',
    body: 'Website, ordering, booking, social, imagery, packaging, branding. Where a site exists, it is fetched and audited for real weaknesses.',
    output: 'detected · not detected · unknown',
  },
  {
    index: '05',
    title: 'Arithmetic ranks them',
    body: 'Six weighted factors, one sum. No language model touches the score, so the same inputs always produce the same number.',
    output: 'one reproducible score',
  },
  {
    index: '06',
    title: 'You get a list you can work',
    body: 'Ranked, explained, with a route to contact each one. Repeat searches never return the same business twice.',
    output: 'ranked leads · contact routes',
  },
];
