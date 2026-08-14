// ─── Admin API client ─────────────────────────────────────────────────────────
// Mirrors leadService: the shared axios instance carries the session cookie and
// the { success, data } envelope is unwrapped once, here.

import { apiClient } from '@/lib/axios';

interface Envelope<T> {
  success: boolean;
  data: T;
}

export interface AdminStats {
  users: number;
  niches: number;
  leads: number;
  businesses: number;
  businessesWithWebsite: number;
  websitesAudited: number;
  leadsByStatus: Record<string, number>;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
  professionalType: string | null;
  hasCompletedOnboarding: boolean;
  createdAt: string;
  leadCount: number;
  nicheCount: number;
  isAdmin: boolean;
}

export interface FreeModel {
  id: string;
  contextLength: number;
}

export interface AiSettings {
  configured: boolean;
  model: string;
  fallbacks: string;
  modelChain: string[];
  freeModels: FreeModel[];
  catalogueError: string | null;
}

export interface ModelTestResult {
  model: string;
  ok: boolean;
  latencyMs: number;
  reply: string;
  error: string | null;
}

export const adminService = {
  async overview() {
    const { data } = await apiClient.get<
      Envelope<{ stats: AdminStats; ai: { configured: boolean; modelChain: string[] } }>
    >('/admin/overview');
    return data.data;
  },

  async users() {
    const { data } = await apiClient.get<Envelope<{ users: AdminUser[] }>>('/admin/users');
    return data.data.users;
  },

  async aiSettings() {
    const { data } = await apiClient.get<Envelope<AiSettings>>('/admin/ai');
    return data.data;
  },

  async updateAi(model: string, fallbacks: string) {
    const { data } = await apiClient.put<Envelope<{ model: string; modelChain: string[] }>>(
      '/admin/ai',
      { model, fallbacks }
    );
    return data.data;
  },

  async testModel(model: string) {
    const { data } = await apiClient.post<Envelope<ModelTestResult>>('/admin/ai/test', { model });
    return data.data;
  },
};
