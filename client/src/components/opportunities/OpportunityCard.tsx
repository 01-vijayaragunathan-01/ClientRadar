// ─── Opportunity Card ─────────────────────────────────────────────────────────

import { useNavigate } from 'react-router-dom';
import { Bookmark, BookmarkCheck, MapPin } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { CompetitionMeter } from '@/components/opportunities/CompetitionMeter';
import { ROUTES } from '@/constants/routes';
import { SCORE_TIER_STYLES, cn, formatRelativeDate, getScoreTier } from '@/lib/utils';
import type { Opportunity } from '@/types/opportunity';

interface OpportunityCardProps {
  opportunity: Opportunity;
  onSave?: (id: string) => void;
  onUnsave?: (id: string) => void;
  className?: string;
}

const SAVED_STATUSES = ['saved', 'contacted', 'interested', 'not_interested', 'converted'];

export function OpportunityCard({
  opportunity,
  onSave,
  onUnsave,
  className,
}: OpportunityCardProps) {
  const navigate = useNavigate();
  const {
    id,
    business,
    matchScore,
    reasons,
    potentialServices,
    competition,
    status,
    isNew,
    detectedAt,
  } = opportunity;

  const isSaved = SAVED_STATUSES.includes(status);
  const tier = getScoreTier(matchScore);

  return (
    <article
      className={cn(
        'group flex flex-col rounded-2xl border border-line bg-panel p-5 transition-colors duration-200 hover:border-line-strong',
        className
      )}
      aria-label={`Opportunity: ${business.name}`}
    >
      <header className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="mb-1.5 flex flex-wrap items-center gap-2">
            <h3 className="truncate font-display text-[15px] font-semibold tracking-[-0.02em] text-chalk">
              {business.name}
            </h3>
            {isNew && (
              <Badge variant="new" size="sm">
                New
              </Badge>
            )}
          </div>
          <p className="flex items-center gap-1.5 text-[12.5px] text-slate">
            <MapPin size={11} className="shrink-0" />
            <span className="truncate">
              {business.category} · {business.location}
            </span>
          </p>
        </div>

        <span
          className={cn(
            'flex size-12 shrink-0 items-center justify-center rounded-2xl border font-mono text-[15px] font-semibold tabular-nums',
            SCORE_TIER_STYLES[tier]
          )}
          aria-label={`Match score ${matchScore} out of 100`}
        >
          {matchScore}
        </span>
      </header>

      {potentialServices.length > 0 && (
        <div className="mt-5">
          <p className="mb-2.5 font-mono text-[9px] tracking-[0.18em] text-faint uppercase">
            Potential services
          </p>
          <div className="flex flex-wrap gap-1.5">
            {potentialServices.slice(0, 4).map((service) => (
              <span
                key={service}
                className="rounded-full border border-line bg-elevated px-2.5 py-1 text-[11px] text-ash"
              >
                {service}
              </span>
            ))}
          </div>
        </div>
      )}

      <ul className="mt-5 flex-1 space-y-2">
        {reasons.slice(0, 3).map((reason) => (
          <li key={reason.text} className="flex items-start gap-2.5 text-[12.5px] leading-relaxed text-ash">
            <span aria-hidden="true" className="mt-1.5 size-1 shrink-0 rounded-full bg-slate" />
            {reason.text}
          </li>
        ))}
      </ul>

      <footer className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4">
        <div className="flex min-w-0 items-center gap-4">
          <CompetitionMeter level={competition} showLabel={false} />
          <span className="truncate font-mono text-[10px] tracking-wide text-faint">
            {formatRelativeDate(detectedAt)}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            onClick={() => (isSaved ? onUnsave?.(id) : onSave?.(id))}
            aria-label={isSaved ? `Remove ${business.name} from saved` : `Save ${business.name}`}
            aria-pressed={isSaved}
            className="cursor-pointer rounded-lg p-2 text-slate transition-colors hover:bg-elevated hover:text-chalk"
          >
            {isSaved ? (
              <BookmarkCheck size={15} className="text-chalk" />
            ) : (
              <Bookmark size={15} />
            )}
          </button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => navigate(ROUTES.OPPORTUNITY_DETAIL(id))}
          >
            View
          </Button>
        </div>
      </footer>
    </article>
  );
}
