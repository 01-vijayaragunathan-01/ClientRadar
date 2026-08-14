// ─── Niche API client ─────────────────────────────────────────────────────────
// A niche is one line of work. A provider can keep several — websites, video
// editing, crafts — and each is searched and de-duplicated independently.

import { apiClient } from '@/lib/axios';
import type { Niche } from '@/types/lead';

interface Envelope<T> {
  success: boolean;
  data: T;
}

export const nicheService = {
  async list(): Promise<Niche[]> {
    const { data } = await apiClient.get<Envelope<{ niches: Niche[] }>>('/niches');
    return data.data.niches;
  },

  /**
   * Creating a niche parses the description server-side, so the caller does not
   * have to run the AI step separately.
   */
  async create(name: string, description: string): Promise<Niche> {
    const { data } = await apiClient.post<Envelope<{ niche: Niche }>>(
      '/niches',
      { name, description },
      // Parsing goes out to a language model, which is slower than a normal
      // request but far quicker than a discovery run.
      { timeout: 60000 }
    );
    return data.data.niche;
  },

  async activate(id: string): Promise<Niche> {
    const { data } = await apiClient.post<Envelope<{ niche: Niche }>>(`/niches/${id}/activate`);
    return data.data.niche;
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`/niches/${id}`);
  },
};
