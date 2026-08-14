// ─── Mock Provider ────────────────────────────────────────────────────────────

import type { ProviderProfile } from '@/types/profile';

export const mockProvider: ProviderProfile = {
  id: 'provider-001',
  name: 'Arjun Krishnamurthy',
  email: 'arjun@example.com',
  professionalType: 'Web Developer',
  description:
    'I build modern, responsive websites for restaurants, cafes, and local businesses. I specialise in online menus, booking systems, and WhatsApp ordering integrations. Most of my clients are based in Chennai and my typical project budget ranges from ₹20,000 to ₹60,000.',
  services: ['website_dev', 'online_menu', 'booking_system', 'whatsapp_ordering', 'ecommerce'],
  targetIndustries: ['restaurant', 'cafe', 'salon', 'retail'],
  location: {
    city: 'Chennai',
    state: 'Tamil Nadu',
    country: 'India',
    radius: 25,
  },
  budget: {
    min: 20000,
    max: 60000,
    currency: 'INR',
  },
  availability: 'available_now',
  completeness: 85,
  createdAt: '2025-07-01T10:00:00Z',
  updatedAt: '2025-07-28T14:00:00Z',
};
