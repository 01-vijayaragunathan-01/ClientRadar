// ─── Auth request validation ──────────────────────────────────────────────────
// The client validates the same rules for immediate feedback, but these are the
// ones that count — a request can always be made without going near the form.

import { z } from 'zod';

const PROFESSIONAL_TYPES = [
  'web_developer',
  'designer',
  'photographer',
  'video_editor',
  'marketing_agency',
  'content_writer',
  'social_media_manager',
  'seo_specialist',
  'consultant',
  'other',
] as const;

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Enter your full name').max(80, 'Name is too long'),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .min(1, 'Email is required')
      .email('Enter a valid email address')
      .max(160, 'Email is too long'),
    // Long passwords are cheap to allow and the cap only exists because bcrypt
    // silently truncates input beyond 72 bytes.
    password: z
      .string()
      .min(8, 'Use at least 8 characters')
      .max(72, 'Password must be 72 characters or fewer'),
    confirmPassword: z.string().min(1, 'Confirm your password'),
    professionalType: z.enum(PROFESSIONAL_TYPES).optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
