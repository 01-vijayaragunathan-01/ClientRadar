// ─── Mock Profile Service ─────────────────────────────────────────────────────
// Replace with real API calls when backend is ready.

import type { ProviderProfile } from '@/types/profile';
import { mockProvider } from '@/data/mockProvider';
import { delay } from '@/lib/utils';

const STORAGE_KEY = 'cr_provider_profile';

function getStored(): ProviderProfile {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return { ...mockProvider };
  try {
    return JSON.parse(raw) as ProviderProfile;
  } catch {
    return { ...mockProvider };
  }
}

function computeCompleteness(profile: ProviderProfile): number {
  let score = 0;
  if (profile.name) score += 10;
  if (profile.professionalType) score += 10;
  if (profile.description && profile.description.length > 20) score += 20;
  if (profile.services.length > 0) score += 15;
  if (profile.targetIndustries.length > 0) score += 15;
  if (profile.location.city) score += 10;
  if (profile.budget.min > 0 && profile.budget.max > 0) score += 10;
  if (profile.availability) score += 10;
  return score;
}

export const profileService = {
  async getProfile(): Promise<ProviderProfile> {
    await delay(400);
    return getStored();
  },

  async updateProfile(updates: Partial<ProviderProfile>): Promise<ProviderProfile> {
    await delay(600);
    const current = getStored();
    const updated: ProviderProfile = {
      ...current,
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    updated.completeness = computeCompleteness(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return updated;
  },

  async saveOnboarding(data: Partial<ProviderProfile>): Promise<ProviderProfile> {
    await delay(800);
    const profile: ProviderProfile = {
      ...mockProvider,
      ...data,
      id: 'provider-001',
      completeness: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    profile.completeness = computeCompleteness(profile);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    return profile;
  },
};
