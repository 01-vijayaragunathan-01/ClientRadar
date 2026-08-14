// ─── Industry Constants ───────────────────────────────────────────────────────

export interface Industry {
  id: string;
  label: string;
  emoji: string;
}

export const INDUSTRIES: Industry[] = [
  { id: 'restaurant', label: 'Restaurants', emoji: '🍽️' },
  { id: 'cafe', label: 'Cafes', emoji: '☕' },
  { id: 'salon', label: 'Salons & Spas', emoji: '✂️' },
  { id: 'gym', label: 'Gyms & Fitness', emoji: '💪' },
  { id: 'retail', label: 'Retail Stores', emoji: '🛍️' },
  { id: 'startup', label: 'Startups', emoji: '🚀' },
  { id: 'real_estate', label: 'Real Estate', emoji: '🏠' },
  { id: 'healthcare', label: 'Healthcare', emoji: '🏥' },
  { id: 'education', label: 'Education', emoji: '📚' },
  { id: 'photography', label: 'Photography Studios', emoji: '📸' },
  { id: 'hotel', label: 'Hotels & Hospitality', emoji: '🏨' },
  { id: 'automotive', label: 'Automotive', emoji: '🚗' },
  { id: 'fashion', label: 'Fashion & Apparel', emoji: '👗' },
  { id: 'events', label: 'Events & Weddings', emoji: '🎉' },
  { id: 'other', label: 'Other', emoji: '🏢' },
];

export const INDUSTRY_LABELS: Record<string, string> = Object.fromEntries(
  INDUSTRIES.map((i) => [i.id, i.label])
);
