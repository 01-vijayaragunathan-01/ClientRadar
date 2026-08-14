// ─── Opportunity Filters ──────────────────────────────────────────────────────

import { Search } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { INDUSTRIES } from '@/constants/industries';
import type { OpportunityFilters } from '@/hooks/useOpportunities';

interface OpportunityFiltersProps {
  filters: OpportunityFilters;
  onChange: (filters: OpportunityFilters) => void;
  resultCount: number;
}

const SORT_OPTIONS = [
  { value: 'best_match', label: 'Best match' },
  { value: 'newest', label: 'Newest' },
  { value: 'highest_opportunity', label: 'Highest opportunity' },
  { value: 'lowest_competition', label: 'Lowest competition' },
];

const COMPETITION_OPTIONS = [
  { value: '', label: 'Any competition' },
  { value: 'low', label: 'Low competition' },
  { value: 'medium', label: 'Medium competition' },
  { value: 'high', label: 'High competition' },
];

const MIN_SCORE_OPTIONS = [
  { value: '0', label: 'Any score' },
  { value: '60', label: '60 and above' },
  { value: '70', label: '70 and above' },
  { value: '80', label: '80 and above' },
  { value: '90', label: '90 and above' },
];

const INDUSTRY_OPTIONS = [
  { value: '', label: 'All industries' },
  ...INDUSTRIES.map((industry) => ({ value: industry.id, label: industry.label })),
];

export function OpportunityFiltersBar({
  filters,
  onChange,
  resultCount,
}: OpportunityFiltersProps) {
  const update = (key: keyof OpportunityFilters, value: string | number) =>
    onChange({ ...filters, [key]: value });

  return (
    <div className="rounded-2xl border border-line bg-panel p-5">
      <Input
        placeholder="Search by business, category or area"
        leftIcon={<Search size={15} />}
        value={filters.search}
        onChange={(e) => update('search', e.target.value)}
        aria-label="Search opportunities"
      />

      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Select
          label="Industry"
          options={INDUSTRY_OPTIONS}
          value={filters.industry}
          onChange={(e) => update('industry', e.target.value)}
        />
        <Select
          label="Minimum score"
          options={MIN_SCORE_OPTIONS}
          value={String(filters.minScore)}
          onChange={(e) => update('minScore', Number(e.target.value))}
        />
        <Select
          label="Competition"
          options={COMPETITION_OPTIONS}
          value={filters.competition}
          onChange={(e) => update('competition', e.target.value)}
        />
        <Select
          label="Sort by"
          options={SORT_OPTIONS}
          value={filters.sortBy}
          onChange={(e) => update('sortBy', e.target.value as OpportunityFilters['sortBy'])}
        />
      </div>

      <p
        aria-live="polite"
        className="mt-5 border-t border-line pt-4 font-mono text-[10px] tracking-[0.14em] text-faint uppercase"
      >
        {resultCount} {resultCount === 1 ? 'match' : 'matches'}
      </p>
    </div>
  );
}
