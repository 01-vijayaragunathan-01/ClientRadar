// ─── Auth service ─────────────────────────────────────────────────────────────
// Talks to the Express API. No credentials or tokens are held here: the server
// sets an HTTP-only session cookie that the browser attaches automatically.

import { apiClient, toApiError } from '@/lib/axios';
import type { AuthUser, LoginCredentials, RegisterData } from '@/types/auth';

interface UserEnvelope {
  success: true;
  data: { user: AuthUser };
}

export const authService = {
  async register(data: RegisterData): Promise<AuthUser> {
    try {
      const response = await apiClient.post<UserEnvelope>('/auth/register', data);
      return response.data.data.user;
    } catch (error) {
      throw toApiError(error);
    }
  },

  async login(credentials: LoginCredentials): Promise<AuthUser> {
    try {
      const response = await apiClient.post<UserEnvelope>('/auth/login', credentials);
      return response.data.data.user;
    } catch (error) {
      throw toApiError(error);
    }
  },

  async logout(): Promise<void> {
    try {
      await apiClient.post('/auth/logout');
    } catch {
      // A failed logout call still means the user wants out; the context clears
      // local state either way and the cookie expires on its own.
    }
  },

  /**
   * Resolves the current session. A signed-out visitor is not an error state,
   * so an unauthenticated response returns null rather than throwing.
   */
  async getCurrentUser(): Promise<AuthUser | null> {
    try {
      const response = await apiClient.get<UserEnvelope>('/auth/me');
      return response.data.data.user;
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.status === 401) return null;
      throw apiError;
    }
  },

  async completeOnboarding(): Promise<AuthUser | null> {
    try {
      const response = await apiClient.post<UserEnvelope>('/auth/complete-onboarding');
      return response.data.data.user;
    } catch (error) {
      throw toApiError(error);
    }
  },
};
