// ─── Utility Functions ────────────────────────────────────────────────────────

/**
 * Merge class names — simple cn utility (no clsx dependency needed)
 */
export function cn(...classes: (string | undefined | null | false)[]): string {
  return classes.filter(Boolean).join(' ');
}

/**
 * Format a number as INR currency
 */
export function formatINR(value: number): string {
  if (value >= 100000) {
    return `₹${(value / 100000).toFixed(1)}L`;
  }
  if (value >= 1000) {
    return `₹${(value / 1000).toFixed(0)}K`;
  }
  return `₹${value}`;
}

/**
 * Format a date string to a readable relative date
 */
export function formatRelativeDate(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
  if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
  return `${Math.floor(diffDays / 365)} years ago`;
}

/**
 * Format a date string to short date format
 */
export function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export type ScoreTier = 'exceptional' | 'strong' | 'moderate' | 'low';

/**
 * Bucket a 0-100 match score. The palette is monochrome, so components render
 * tiers through contrast and weight rather than hue — see SCORE_TIER_STYLES.
 */
export function getScoreTier(score: number): ScoreTier {
  if (score >= 85) return 'exceptional';
  if (score >= 75) return 'strong';
  if (score >= 60) return 'moderate';
  return 'low';
}

/** Tailwind classes for each tier: text, subtle surface, and hairline. */
export const SCORE_TIER_STYLES: Record<ScoreTier, string> = {
  exceptional: 'text-ink bg-chalk border-chalk',
  strong: 'text-chalk bg-chalk/10 border-chalk/30',
  moderate: 'text-ash bg-elevated border-line-strong',
  low: 'text-slate bg-panel border-line',
};

/** Just the foreground colour for a tier, for text sitting on its own. */
export const SCORE_TIER_TEXT: Record<ScoreTier, string> = {
  exceptional: 'text-chalk',
  strong: 'text-chalk',
  moderate: 'text-ash',
  low: 'text-slate',
};

export function getScoreLabel(score: number): string {
  if (score >= 90) return 'Excellent';
  if (score >= 80) return 'Strong';
  if (score >= 70) return 'Good';
  if (score >= 60) return 'Fair';
  return 'Low';
}

/** Competition is ranked, not coloured — fewer filled bars means less competition. */
export function competitionBars(level: 'low' | 'medium' | 'high'): number {
  return { low: 1, medium: 2, high: 3 }[level];
}

/**
 * Simulate an async delay (for mock services)
 */
export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Get initials from a name string
 */
export function getInitials(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase();
}

/**
 * Get a greeting based on current time
 */
export function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

/**
 * Truncate a string to a max length
 */
export function truncate(str: string, max: number): string {
  if (str.length <= max) return str;
  return `${str.slice(0, max)}…`;
}
