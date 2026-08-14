// ─── useSavedOpportunities Hook ───────────────────────────────────────────────

import { useMemo, useState } from 'react';
import { useAppContext } from '@/contexts/AppContext';
import type { OpportunityStatus } from '@/types/opportunity';

export type SavedTab = 'all' | 'new' | 'contacted' | 'interested' | 'not_interested';

export function useSavedOpportunities() {
  const { savedOpportunities, updateOpportunityStatus } = useAppContext();
  const [activeTab, setActiveTab] = useState<SavedTab>('all');

  const filtered = useMemo(() => {
    if (activeTab === 'all') return savedOpportunities;
    return savedOpportunities.filter((o) => o.status === activeTab);
  }, [savedOpportunities, activeTab]);

  const counts = useMemo(() => ({
    all: savedOpportunities.length,
    new: savedOpportunities.filter((o) => o.status === 'new').length,
    contacted: savedOpportunities.filter((o) => o.status === 'contacted').length,
    interested: savedOpportunities.filter((o) => o.status === 'interested').length,
    not_interested: savedOpportunities.filter((o) => o.status === 'not_interested').length,
  }), [savedOpportunities]);

  return {
    saved: filtered,
    allSaved: savedOpportunities,
    activeTab,
    setActiveTab,
    counts,
    updateStatus: (id: string, status: OpportunityStatus) =>
      updateOpportunityStatus(id, status),
  };
}
