// ─── Score Breakdown ──────────────────────────────────────────────────────────
// The six factors behind a match score, each shown with its weight so the
// contribution of a strong-but-lightly-weighted factor is not overread.

import type { ScoreBreakdown as ScoreBreakdownType } from '@/types/opportunity';

interface ScoreBreakdownProps {
  breakdown: ScoreBreakdownType;
}

const FACTORS: { key: keyof ScoreBreakdownType; label: string; weight: number }[] = [
  { key: 'industryFit', label: 'Industry fit', weight: 25 },
  { key: 'serviceGap', label: 'Service gap fit', weight: 25 },
  { key: 'locationFit', label: 'Location fit', weight: 15 },
  { key: 'budgetFit', label: 'Budget fit', weight: 15 },
  { key: 'opportunitySize', label: 'Opportunity size', weight: 10 },
  { key: 'freshness', label: 'Freshness', weight: 10 },
];

export function ScoreBreakdown({ breakdown }: ScoreBreakdownProps) {
  return (
    <ul className="space-y-5">
      {FACTORS.map(({ key, label, weight }) => {
        const value = Math.min(100, Math.max(0, breakdown[key] ?? 0));
        return (
          <li key={key}>
            <div className="mb-2.5 flex items-baseline justify-between gap-3">
              <span className="text-[13px] text-ash">
                {label}
                <span className="ml-2 font-mono text-[10px] text-faint">{weight}%</span>
              </span>
              <span className="font-mono text-[13px] font-medium text-chalk tabular-nums">
                {value}
              </span>
            </div>
            <div className="h-px w-full bg-line">
              <div
                className="h-px bg-chalk transition-[width] duration-700 ease-out"
                style={{ width: `${value}%` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
