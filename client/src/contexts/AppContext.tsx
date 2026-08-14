// ─── App Context ──────────────────────────────────────────────────────────────

import React, { createContext, useContext, useState, useCallback } from 'react';
import type { Opportunity, OpportunityStatus } from '@/types/opportunity';
import type { ProviderProfile } from '@/types/profile';
import { mockOpportunities } from '@/data/mockOpportunities';
import { mockProvider } from '@/data/mockProvider';

interface AppContextValue {
  opportunities: Opportunity[];
  profile: ProviderProfile;
  updateOpportunityStatus: (id: string, status: OpportunityStatus) => void;
  updateProfile: (updates: Partial<ProviderProfile>) => void;
  savedOpportunities: Opportunity[];
}

const AppContext = createContext<AppContextValue | null>(null);

// Try to restore from localStorage, fall back to mock
function loadOpportunities(): Opportunity[] {
  const raw = localStorage.getItem('cr_opportunities');
  if (!raw) return [...mockOpportunities];
  try { return JSON.parse(raw) as Opportunity[]; } catch { return [...mockOpportunities]; }
}

function loadProfile(): ProviderProfile {
  const raw = localStorage.getItem('cr_provider_profile');
  if (!raw) return { ...mockProvider };
  try { return JSON.parse(raw) as ProviderProfile; } catch { return { ...mockProvider }; }
}

function saveOpportunities(opps: Opportunity[]): void {
  localStorage.setItem('cr_opportunities', JSON.stringify(opps));
}

function saveProfile(profile: ProviderProfile): void {
  localStorage.setItem('cr_provider_profile', JSON.stringify(profile));
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [opportunities, setOpportunities] = useState<Opportunity[]>(loadOpportunities);
  const [profile, setProfile] = useState<ProviderProfile>(loadProfile);

  const updateOpportunityStatus = useCallback((id: string, status: OpportunityStatus) => {
    setOpportunities((prev) => {
      const updated = prev.map((o) =>
        o.id === id
          ? {
              ...o,
              status,
              savedAt: status === 'saved' ? new Date().toISOString() : o.savedAt,
              contactedAt: status === 'contacted' ? new Date().toISOString() : o.contactedAt,
            }
          : o
      );
      saveOpportunities(updated);
      return updated;
    });
  }, []);

  const updateProfile = useCallback((updates: Partial<ProviderProfile>) => {
    setProfile((prev) => {
      const updated = { ...prev, ...updates, updatedAt: new Date().toISOString() };
      saveProfile(updated);
      return updated;
    });
  }, []);

  const savedOpportunities = opportunities.filter((o) =>
    ['saved', 'contacted', 'interested', 'not_interested', 'converted'].includes(o.status)
  );

  return (
    <AppContext.Provider
      value={{ opportunities, profile, updateOpportunityStatus, updateProfile, savedOpportunities }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppContext must be used within AppProvider');
  return ctx;
}
