// ─── Lead request validation ──────────────────────────────────────────────────

import { z } from 'zod';
import { BUSINESS_CATEGORIES } from '../constants/categories';
import { CREATOR_CATEGORIES } from '../constants/creators';

// Places and creators share one field: the id itself selects the data source.
const CATEGORY_IDS = [
  ...BUSINESS_CATEGORIES.map((c) => c.id),
  ...CREATOR_CATEGORIES.map((c) => c.id),
] as [string, ...string[]];

export const LEAD_STATUSES = [
  'new',
  'saved',
  'contacted',
  'interested',
  'not_interested',
  'converted',
] as const;

export const discoverSchema = z.object({
  area: z
    .string()
    .trim()
    .min(2, 'Enter a city or area, e.g. Madurai')
    .max(120, 'That area name is too long'),
  /**
   * "india" appends the country to the geocoder query so "Salem" resolves to
   * Tamil Nadu rather than Oregon. "international" leaves the query alone so
   * any city on earth can be searched.
   */
  region: z.enum(['india', 'international']).default('india'),
  /**
   * Either a known category id, or free text describing the clients wanted
   * ("small youtubers", "wedding halls"). Free text is resolved server-side,
   * so the provider is never limited to a fixed dropdown.
   */
  category: z.string().trim().min(2, 'Say who you want to find').max(120),
  // Capped because each lead is a real upstream fetch plus a database write,
  // and the free map APIs are shared infrastructure.
  count: z.coerce.number().int().min(1, 'Ask for at least 1 lead').max(50, 'Maximum 50 leads per search'),
  /** Which line of work to search for; defaults to the active niche. */
  nicheId: z.string().min(1).optional(),
});

export const listLeadsSchema = z.object({
  status: z.enum(LEAD_STATUSES).optional(),
  category: z.enum(CATEGORY_IDS).optional(),
  minScore: z.coerce.number().min(0).max(100).optional(),
  search: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const updateStatusSchema = z.object({
  status: z.enum(LEAD_STATUSES),
});

export const parseProfileSchema = z.object({
  description: z
    .string()
    .trim()
    .min(20, 'Describe your services in a little more detail')
    .max(4000, 'Keep the description under 4000 characters'),
});
