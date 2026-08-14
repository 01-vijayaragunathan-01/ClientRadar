// ─── useOpportunities Hook ────────────────────────────────────────────────────

import { useMemo, useState } from 'react';
import { useAppContext } from '@/contexts/AppContext';
import type { Opportunity, CompetitionLevel } from '@/types/opportunity';

export interface OpportunityFilters {
  search: string;
  industry: string;
  location: string;
  minScore: number;
  competition: CompetitionLevel | '';
  sortBy: 'best_match' | 'newest' | 'highest_opportunity' | 'lowest_competition';
}

export function useOpportunities() {
  const { opportunities, updateOpportunityStatus } = useAppContext();

  const [filters, setFilters] = useState<OpportunityFilters>({
    search: '',
    industry: '',
    location: '',
    minScore: 0,
    competition: '',
    sortBy: 'best_match',
  });

  const filtered = useMemo(() => {
    let result = [...opportunities];

    if (filters.search) {
      const q = filters.search.toLowerCase();
      result = result.filter(
        (o) =>
          o.business.name.toLowerCase().includes(q) ||
          o.business.category.toLowerCase().includes(q) ||
          o.business.location.toLowerCase().includes(q)
      );
    }

    if (filters.industry) {
      result = result.filter((o) => o.business.industry === filters.industry);
    }

    if (filters.location) {
      const loc = filters.location.toLowerCase();
      result = result.filter((o) => o.business.location.toLowerCase().includes(loc));
    }

    if (filters.minScore > 0) {
      result = result.filter((o) => o.matchScore >= filters.minScore);
    }

    if (filters.competition) {
      result = result.filter((o) => o.competition === filters.competition);
    }

    switch (filters.sortBy) {
      case 'best_match':
        result.sort((a, b) => b.matchScore - a.matchScore);
        break;
      case 'newest':
        result.sort(
          (a, b) => new Date(b.detectedAt).getTime() - new Date(a.detectedAt).getTime()
        );
        break;
      case 'highest_opportunity':
        result.sort((a, b) => b.scoreBreakdown.opportunitySize - a.scoreBreakdown.opportunitySize);
        break;
      case 'lowest_competition':
        result.sort((a, b) => {
          const order = { low: 0, medium: 1, high: 2 };
          return order[a.competition] - order[b.competition];
        });
        break;
    }

    return result;
  }, [opportunities, filters]);

  const newCount = opportunities.filter((o) => o.isNew).length;
  const highMatchCount = opportunities.filter((o) => o.matchScore >= 80).length;

  return {
    opportunities: filtered,
    allOpportunities: opportunities,
    filters,
    setFilters,
    updateOpportunityStatus,
    newCount,
    highMatchCount,
    getById: (id: string): Opportunity | undefined =>
      opportunities.find((o) => o.id === id),
  };
}
