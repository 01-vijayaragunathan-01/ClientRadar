// ─── Mock Stats ───────────────────────────────────────────────────────────────

export interface DashboardStats {
  newOpportunities: number;
  highMatch: number;
  saved: number;
  contacted: number;
}

export interface ActivityDataPoint {
  date: string;
  opportunities: number;
  saved: number;
}

export const mockDashboardStats: DashboardStats = {
  newOpportunities: 24,
  highMatch: 8,
  saved: 12,
  contacted: 5,
};

export const mockActivityData: ActivityDataPoint[] = [
  { date: 'Mon', opportunities: 4, saved: 2 },
  { date: 'Tue', opportunities: 6, saved: 3 },
  { date: 'Wed', opportunities: 3, saved: 1 },
  { date: 'Thu', opportunities: 8, saved: 4 },
  { date: 'Fri', opportunities: 5, saved: 2 },
  { date: 'Sat', opportunities: 7, saved: 3 },
  { date: 'Sun', opportunities: 2, saved: 1 },
];
