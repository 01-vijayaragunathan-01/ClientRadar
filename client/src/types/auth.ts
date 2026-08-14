// ─── Auth Types ───────────────────────────────────────────────────────────────
// Mirrors the AuthUserDto the API returns. A password hash is never part of
// this shape, on either side of the wire.

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
  professionalType: string | null;
  hasCompletedOnboarding: boolean;
  /** Shows the admin nav entry. The API enforces access separately. */
  isAdmin?: boolean;
  createdAt: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  professionalType?: string;
}
