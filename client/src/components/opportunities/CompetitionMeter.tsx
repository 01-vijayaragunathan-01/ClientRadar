// ─── Competition Meter ────────────────────────────────────────────────────────
// Three bars, filled left to right. Fewer filled bars means fewer providers are
// already visible around this business — the ranking advantage, not a warning.

import { cn, competitionBars } from '@/lib/utils';
import type { CompetitionLevel } from '@/types/opportunity';

interface CompetitionMeterProps {
  level: CompetitionLevel;
  showLabel?: boolean;
  className?: string;
}

export function CompetitionMeter({ level, showLabel = true, className }: CompetitionMeterProps) {
  const filled = competitionBars(level);

  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <span className="flex items-end gap-0.5" aria-hidden="true">
        {[1, 2, 3].map((bar) => (
          <span
            key={bar}
            className={cn(
              'w-1 rounded-[1px]',
              bar === 1 ? 'h-1.5' : bar === 2 ? 'h-2.5' : 'h-3.5',
              bar <= filled ? 'bg-chalk' : 'bg-line-strong'
            )}
          />
        ))}
      </span>
      {showLabel && (
        <span className="font-mono text-[10px] tracking-[0.1em] text-slate uppercase">
          {level} competition
        </span>
      )}
    </span>
  );
}
