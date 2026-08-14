// ─── Creator niches ───────────────────────────────────────────────────────────
// The equivalent of BUSINESS_CATEGORIES for people who publish rather than
// trade from premises. Each entry becomes a YouTube search, so the query terms
// matter more than the label.

export interface CreatorCategory {
  id: string;
  label: string;
  /** Search terms sent to YouTube, joined with OR semantics by the API. */
  query: string;
  /**
   * Rough project value a provider might quote a creator of this kind, in INR.
   * Creators pay less than venues, which the budget factor should reflect
   * rather than scoring every channel as a mismatch.
   */
  typicalProjectValue: number;
}

export const CREATOR_CATEGORIES: CreatorCategory[] = [
  { id: 'creator_food', label: 'Food & cooking creators', query: 'cooking recipe food vlog', typicalProjectValue: 15000 },
  { id: 'creator_travel', label: 'Travel creators', query: 'travel vlog', typicalProjectValue: 18000 },
  { id: 'creator_fitness', label: 'Fitness creators', query: 'fitness workout home gym', typicalProjectValue: 15000 },
  { id: 'creator_beauty', label: 'Beauty & fashion creators', query: 'makeup skincare fashion haul', typicalProjectValue: 16000 },
  { id: 'creator_tech', label: 'Tech creators', query: 'tech review gadgets unboxing', typicalProjectValue: 20000 },
  { id: 'creator_education', label: 'Education & tutorial creators', query: 'tutorial course lesson explained', typicalProjectValue: 20000 },
  { id: 'creator_gaming', label: 'Gaming creators', query: 'gameplay gaming stream highlights', typicalProjectValue: 12000 },
  { id: 'creator_music', label: 'Music creators', query: 'music cover original song', typicalProjectValue: 15000 },
  { id: 'creator_comedy', label: 'Comedy & sketch creators', query: 'comedy sketch skit', typicalProjectValue: 14000 },
  { id: 'creator_business', label: 'Business & finance creators', query: 'business finance startup investing', typicalProjectValue: 25000 },
];

export const CREATOR_BY_ID = new Map(CREATOR_CATEGORIES.map((c) => [c.id, c]));

export function isCreatorCategory(id: string): boolean {
  return CREATOR_BY_ID.has(id);
}
