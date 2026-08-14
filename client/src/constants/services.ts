// ─── Service Constants ────────────────────────────────────────────────────────

export interface Service {
  id: string;
  label: string;
  category: string;
}

export const SERVICES: Service[] = [
  // Web & Development
  { id: 'website_dev', label: 'Website Development', category: 'Web & Dev' },
  { id: 'ecommerce', label: 'E-commerce', category: 'Web & Dev' },
  { id: 'mobile_app', label: 'Mobile App Development', category: 'Web & Dev' },
  { id: 'landing_page', label: 'Landing Pages', category: 'Web & Dev' },

  // Design
  { id: 'ui_ux', label: 'UI/UX Design', category: 'Design' },
  { id: 'branding', label: 'Branding & Identity', category: 'Design' },
  { id: 'logo_design', label: 'Logo Design', category: 'Design' },
  { id: 'print_design', label: 'Print Design', category: 'Design' },

  // Media
  { id: 'photography', label: 'Photography', category: 'Media' },
  { id: 'video_editing', label: 'Video Editing', category: 'Media' },
  { id: 'drone', label: 'Drone Videography', category: 'Media' },
  { id: 'product_photos', label: 'Product Photography', category: 'Media' },

  // Marketing
  { id: 'social_media', label: 'Social Media Management', category: 'Marketing' },
  { id: 'seo', label: 'SEO', category: 'Marketing' },
  { id: 'content_writing', label: 'Content Writing', category: 'Marketing' },
  { id: 'google_ads', label: 'Google Ads', category: 'Marketing' },
  { id: 'email_marketing', label: 'Email Marketing', category: 'Marketing' },

  // Consulting
  { id: 'business_consulting', label: 'Business Consulting', category: 'Consulting' },
  { id: 'digital_strategy', label: 'Digital Strategy', category: 'Consulting' },

  // Hospitality-specific
  { id: 'online_menu', label: 'Online Menu', category: 'Hospitality' },
  { id: 'booking_system', label: 'Booking System', category: 'Hospitality' },
  { id: 'whatsapp_ordering', label: 'WhatsApp Ordering', category: 'Hospitality' },
];

export const SERVICE_LABELS: Record<string, string> = Object.fromEntries(
  SERVICES.map((s) => [s.id, s.label])
);

export const PROFESSIONAL_TYPES = [
  { id: 'web_developer', label: 'Web Developer' },
  { id: 'designer', label: 'Graphic Designer' },
  { id: 'photographer', label: 'Photographer' },
  { id: 'video_editor', label: 'Video Editor' },
  { id: 'marketing_agency', label: 'Marketing Agency' },
  { id: 'content_writer', label: 'Content Writer' },
  { id: 'social_media_manager', label: 'Social Media Manager' },
  { id: 'seo_specialist', label: 'SEO Specialist' },
  { id: 'consultant', label: 'Consultant' },
  { id: 'other', label: 'Other' },
];

export const RADIUS_OPTIONS = [
  { value: 10, label: '10 km' },
  { value: 25, label: '25 km' },
  { value: 50, label: '50 km' },
  { value: 100, label: '100 km' },
  { value: 0, label: 'Remote / Anywhere' },
];
