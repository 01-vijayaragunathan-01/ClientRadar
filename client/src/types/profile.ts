// ─── Profile Types ────────────────────────────────────────────────────────────

export type AvailabilityStatus =
  | 'available_now'
  | 'available_this_week'
  | 'busy'
  | 'accepting_future';

export interface BudgetRange {
  min: number;
  max: number;
  currency: 'INR' | 'USD' | 'EUR';
}

export interface LocationPreference {
  city: string;
  state: string;
  country: string;
  radius: number; // km; 0 = remote/anywhere
}

export interface ProviderProfile {
  id: string;
  name: string;
  email: string;
  professionalType: string;
  description: string;
  services: string[];
  targetIndustries: string[];
  location: LocationPreference;
  budget: BudgetRange;
  availability: AvailabilityStatus;
  avatarUrl?: string;
  completeness: number; // 0-100
  createdAt: string;
  updatedAt: string;
}

export type ProfessionalType =
  | 'web_developer'
  | 'designer'
  | 'photographer'
  | 'video_editor'
  | 'marketing_agency'
  | 'content_writer'
  | 'social_media_manager'
  | 'seo_specialist'
  | 'consultant'
  | 'other';
