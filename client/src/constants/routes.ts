// ─── Application Routes ───────────────────────────────────────────────────────

export const ROUTES = {
  // Public
  HOME: '/',
  LOGIN: '/login',
  REGISTER: '/register',

  // Onboarding
  ONBOARDING: '/onboarding',

  // App
  DASHBOARD: '/dashboard',
  FIND_LEADS: '/find-leads',
  OPPORTUNITIES: '/opportunities',
  OPPORTUNITY_DETAIL: (id: string) => `/opportunities/${id}`,
  OPPORTUNITY_DETAIL_PATTERN: '/opportunities/:id',
  SAVED: '/saved',
  PROFILE: '/profile',
  PROFILE_EDIT: '/profile/edit',
  SETTINGS: '/settings',
  ADMIN: '/admin',

  // Fallback
  NOT_FOUND: '*',
} as const;
