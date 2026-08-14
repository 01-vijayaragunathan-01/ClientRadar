// ─── Recent Opportunities ─────────────────────────────────────────────────────

import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { ROUTES } from '@/constants/routes';
import { SCORE_TIER_STYLES, cn, getScoreTier } from '@/lib/utils';
import type { Opportunity } from '@/types/opportunity';

interface RecentOpportunitiesProps {
  opportunities: Opportunity[];
}

export function RecentOpportunities({ opportunities }: RecentOpportunitiesProps) {
  const navigate = useNavigate();

  if (opportunities.length === 0) {
    return <p className="py-8 text-center text-[13px] text-slate">Nothing saved yet.</p>;
  }

  return (
    <ul className="-mx-2">
      {opportunities.map((opportunity) => (
        <li key={opportunity.id}>
          <button
            onClick={() => navigate(ROUTES.OPPORTUNITY_DETAIL(opportunity.id))}
            className="group flex w-full cursor-pointer items-center gap-3.5 rounded-xl px-2 py-2.5 text-left transition-colors hover:bg-raised"
          >
            <span
              className={cn(
                'flex size-9 shrink-0 items-center justify-center rounded-xl border font-mono text-[12px] font-semibold tabular-nums',
                SCORE_TIER_STYLES[getScoreTier(opportunity.matchScore)]
              )}
            >
              {opportunity.matchScore}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-medium text-chalk">
                {opportunity.business.name}
              </span>
              <span className="block truncate text-[11px] text-slate">
                {opportunity.business.location}
              </span>
            </span>
            <ArrowRight
              size={14}
              className="shrink-0 text-faint transition-colors group-hover:text-ash"
            />
          </button>
        </li>
      ))}
    </ul>
  );
}
