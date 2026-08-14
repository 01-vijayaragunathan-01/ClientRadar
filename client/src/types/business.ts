// ─── Business Types ───────────────────────────────────────────────────────────

export type DigitalPresenceStatus = 'detected' | 'not_detected' | 'unknown';

export interface DigitalPresenceItem {
  label: string;
  status: DigitalPresenceStatus;
}

export interface Business {
  id: string;
  name: string;
  category: string;
  industry: string;
  location: string;
  address: string;
  rating: number;
  reviewCount: number;
  description: string;
  digitalPresence: {
    website: DigitalPresenceStatus;
    googleBusiness: DigitalPresenceStatus;
    instagram: DigitalPresenceStatus;
    facebook: DigitalPresenceStatus;
    onlineMenu: DigitalPresenceStatus;
    booking: DigitalPresenceStatus;
    whatsapp: DigitalPresenceStatus;
    onlineOrdering: DigitalPresenceStatus;
  };
  phone?: string;
  imageUrl?: string;
  createdAt: string;
  updatedAt: string;
}
