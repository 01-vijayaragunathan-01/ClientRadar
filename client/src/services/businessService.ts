// ─── Mock Business Service ────────────────────────────────────────────────────
// Replace with real API calls when backend is ready.

import type { Business } from '@/types/business';
import { mockBusinesses } from '@/data/mockBusinesses';
import { delay } from '@/lib/utils';

export const businessService = {
  async getAll(): Promise<Business[]> {
    await delay(500);
    return [...mockBusinesses];
  },

  async getById(id: string): Promise<Business | null> {
    await delay(300);
    return mockBusinesses.find((b) => b.id === id) ?? null;
  },
};
