// ─── Saved Opportunities ──────────────────────────────────────────────────────

import { useNavigate } from 'react-router-dom';
import { Bookmark } from 'lucide-react';
import { PageContainer, PageHeader } from '@/components/layout/PageContainer';
import { OpportunityCard } from '@/components/opportunities/OpportunityCard';
import { Tabs } from '@/components/ui/Tabs';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { Button } from '@/components/ui/Button';
import { useSavedOpportunities, type SavedTab } from '@/hooks/useSavedOpportunities';
import { ROUTES } from '@/constants/routes';
import type { OpportunityStatus } from '@/types/opportunity';

const STATUS_OPTIONS: { value: OpportunityStatus; label: string }[] = [
  { value: 'saved', label: 'Saved' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'interested', label: 'Interested' },
  { value: 'not_interested', label: 'Not interested' },
  { value: 'converted', label: 'Converted' },
];

export function SavedOpportunities() {
  const navigate = useNavigate();
  const { saved, allSaved, activeTab, setActiveTab, counts, updateStatus } =
    useSavedOpportunities();

  const tabs: { id: SavedTab; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: counts.all },
    { id: 'contacted', label: 'Contacted', count: counts.contacted },
    { id: 'interested', label: 'Interested', count: counts.interested },
    { id: 'not_interested', label: 'Not interested', count: counts.not_interested },
  ];

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Shortlist"
        title="Saved opportunities"
        subtitle="Track where each conversation stands, from first save through to a signed project."
      />

      {allSaved.length === 0 ? (
        <EmptyState
          icon={<Bookmark size={22} />}
          title="Nothing saved yet"
          description="Save an opportunity from the discovery feed and it will appear here, ready to track."
          action={
            <Button onClick={() => navigate(ROUTES.OPPORTUNITIES)}>Browse opportunities</Button>
          }
        />
      ) : (
        <>
          <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} className="mb-8" />

          {saved.length === 0 ? (
            <EmptyState
              icon={<Bookmark size={22} />}
              title="Nothing at this stage"
              description="Move an opportunity into this stage and it will show up here."
            />
          ) : (
            <div className="space-y-4">
              {saved.map((opportunity) => (
                <div
                  key={opportunity.id}
                  className="overflow-hidden rounded-2xl border border-line bg-panel"
                >
                  <OpportunityCard
                    opportunity={opportunity}
                    onSave={(id) => updateStatus(id, 'saved')}
                    onUnsave={(id) => updateStatus(id, 'new')}
                    className="border-0 bg-transparent hover:border-0"
                  />

                  <div className="flex flex-wrap items-center gap-2 border-t border-line bg-raised px-5 py-4">
                    <span className="mr-1 font-mono text-[9px] tracking-[0.16em] text-faint uppercase">
                      Stage
                    </span>
                    {STATUS_OPTIONS.map((option) => (
                      <Chip
                        key={option.value}
                        size="sm"
                        active={opportunity.status === option.value}
                        onClick={() => updateStatus(opportunity.id, option.value)}
                      >
                        {option.label}
                      </Chip>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </PageContainer>
  );
}
