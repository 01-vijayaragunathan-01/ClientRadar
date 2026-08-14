// ─── Opportunity Types ────────────────────────────────────────────────────────

import type { Business } from './business';

export type OpportunityStatus =
  | 'new'
  | 'saved'
  | 'contacted'
  | 'interested'
  | 'not_interested'
  | 'converted';

export type CompetitionLevel = 'low' | 'medium' | 'high';

export interface ScoreBreakdown {
  industryFit: number;
  serviceGap: number;
  locationFit: number;
  budgetFit: number;
  opportunitySize: number;
  freshness: number;
}

export interface OpportunityReason {
  icon: 'check' | 'x' | 'info';
  text: string;
  weight: 'high' | 'medium' | 'low';
}

export interface Opportunity {
  id: string;
  business: Business;
  matchScore: number;
  scoreBreakdown: ScoreBreakdown;
  reasons: OpportunityReason[];
  potentialServices: string[];
  competition: CompetitionLevel;
  competitionNote: string;
  status: OpportunityStatus;
  isNew: boolean;
  detectedAt: string;
  savedAt?: string;
  contactedAt?: string;
  notes?: string;
}
