// ─── Lead API client ──────────────────────────────────────────────────────────
// Every call goes through the shared axios instance, which sends the session
// cookie. The API answers with a { success, data } / { success, error }
// envelope, so unwrapping and error shaping happen once, here.

import axios from 'axios';
import { apiClient } from '@/lib/axios';
import type {
  BusinessCategoryOption,
  DiscoverySummary,
  Lead,
  LeadStatus,
  Pagination,
  ParseProfileResponse,
  ProviderTargetingProfile,
  Region,
} from '@/types/lead';

interface Envelope<T> {
  success: boolean;
  data: T;
}

/** Turns an axios failure into the message the API actually sent. */
export function apiErrorMessage(error: unknown, fallback = 'Something went wrong.'): string {
  if (axios.isAxiosError(error)) {
    const apiMessage = error.response?.data?.error?.message;
    if (typeof apiMessage === 'string') return apiMessage;
    if (error.code === 'ECONNABORTED') return 'The request timed out. Try again.';
    if (!error.response) return 'Cannot reach the API. Is the server running on port 4000?';
  }
  return fallback;
}

export interface DiscoverInput {
  area: string;
  /** Omitted means India, matching the server-side default. */
  region?: Region;
  category: string;
  count: number;
}

export interface DiscoverResponse {
  summary: DiscoverySummary;
  leads: Lead[];
}

export interface ListLeadsParams {
  status?: LeadStatus;
  category?: string;
  minScore?: number;
  search?: string;
  page?: number;
  pageSize?: number;
}

export const leadService = {
  async categories(): Promise<BusinessCategoryOption[]> {
    const { data } = await apiClient.get<Envelope<{ categories: BusinessCategoryOption[] }>>(
      '/leads/categories'
    );
    return data.data.categories;
  },

  async discover(input: DiscoverInput): Promise<DiscoverResponse> {
    // Discovery hits live map APIs and audits websites, so it needs far longer
    // than the client default before it is considered failed.
    const { data } = await apiClient.post<Envelope<DiscoverResponse>>('/leads/discover', input, {
      timeout: 120000,
    });
    return data.data;
  },

  async list(params: ListLeadsParams = {}): Promise<{ items: Lead[]; pagination: Pagination }> {
    const { data } = await apiClient.get<Envelope<{ items: Lead[]; pagination: Pagination }>>(
      '/leads',
      { params }
    );
    return data.data;
  },

  async get(id: string): Promise<Lead> {
    const { data } = await apiClient.get<Envelope<{ lead: Lead }>>(`/leads/${id}`);
    return data.data.lead;
  },

  async updateStatus(id: string, status: LeadStatus): Promise<Lead> {
    const { data } = await apiClient.patch<Envelope<{ lead: Lead }>>(`/leads/${id}/status`, {
      status,
    });
    return data.data.lead;
  },

  // Profile calls are also exposed here so a page that already imports
  // leadService does not need a second import just to read or set targeting.
  getProfile: (): Promise<ProviderTargetingProfile | null> => profileService.get(),
  parseProfile: (description: string): Promise<ParseProfileResponse> =>
    profileService.parse(description),
  saveProfile: (description: string, profile: ParseProfileResponse['profile']): Promise<void> =>
    profileService.save(description, profile),
};

export const profileService = {
  async get(): Promise<ProviderTargetingProfile | null> {
    const { data } = await apiClient.get<Envelope<{ profile: ProviderTargetingProfile | null }>>(
      '/profile'
    );
    return data.data.profile;
  },

  async parse(description: string): Promise<ParseProfileResponse> {
    const { data } = await apiClient.post<Envelope<ParseProfileResponse>>(
      '/ai/parse-provider-profile',
      { description },
      { timeout: 60000 }
    );
    return data.data;
  },

  async save(description: string, profile: ParseProfileResponse['profile']): Promise<void> {
    await apiClient.post('/ai/save-provider-profile', { description, profile });
  },
};
