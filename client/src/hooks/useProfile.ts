// ─── useProfile Hook ──────────────────────────────────────────────────────────

import { useAppContext } from '@/contexts/AppContext';

export function useProfile() {
  const { profile, updateProfile } = useAppContext();
  return { profile, updateProfile };
}
