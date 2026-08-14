// ─── Mock Opportunity Service ─────────────────────────────────────────────────
// Replace with real API calls when backend is ready.

import type { Opportunity, OpportunityStatus } from '@/types/opportunity';
import { mockOpportunities } from '@/data/mockOpportunities';
import { delay } from '@/lib/utils';

const STORAGE_KEY = 'cr_opportunities';

function getStored(): Opportunity[] {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return [...mockOpportunities];
  try {
    return JSON.parse(raw) as Opportunity[];
  } catch {
    return [...mockOpportunities];
  }
}

function setStored(opportunities: Opportunity[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(opportunities));
}

export const opportunityService = {
  async getAll(): Promise<Opportunity[]> {
    await delay(600);
    return getStored();
  },

  async getById(id: string): Promise<Opportunity | null> {
    await delay(400);
    const list = getStored();
    return list.find((o) => o.id === id) ?? null;
  },

  async getSaved(): Promise<Opportunity[]> {
    await delay(500);
    const list = getStored();
    return list.filter((o) =>
      ['saved', 'contacted', 'interested', 'not_interested', 'converted'].includes(o.status)
    );
  },

  async updateStatus(id: string, status: OpportunityStatus): Promise<Opportunity> {
    await delay(300);
    const list = getStored();
    const idx = list.findIndex((o) => o.id === id);
    if (idx === -1) throw new Error('Opportunity not found');

    const updated = {
      ...list[idx],
      status,
      savedAt: status === 'saved' ? new Date().toISOString() : list[idx].savedAt,
      contactedAt: status === 'contacted' ? new Date().toISOString() : list[idx].contactedAt,
    };
    list[idx] = updated;
    setStored(list);
    return updated;
  },

  async save(id: string): Promise<Opportunity> {
    return this.updateStatus(id, 'saved');
  },

  async unsave(id: string): Promise<Opportunity> {
    return this.updateStatus(id, 'new');
  },

  resetToMock(): void {
    localStorage.removeItem(STORAGE_KEY);
  },
};
