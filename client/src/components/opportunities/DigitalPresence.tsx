// ─── Digital Presence ─────────────────────────────────────────────────────────

import { SignalRow, type SignalStatus } from '@/components/landing/SignalDot';
import type { Business } from '@/types/business';

const ROWS: { key: keyof Business['digitalPresence']; label: string }[] = [
  { key: 'googleBusiness', label: 'Google Business listing' },
  { key: 'website', label: 'Official website' },
  { key: 'instagram', label: 'Instagram' },
  { key: 'facebook', label: 'Facebook page' },
  { key: 'onlineMenu', label: 'Online menu' },
  { key: 'onlineOrdering', label: 'Online ordering' },
  { key: 'booking', label: 'Booking system' },
  { key: 'whatsapp', label: 'WhatsApp Business' },
];

export function DigitalPresence({ business }: { business: Business }) {
  return (
    <div>
      {ROWS.map(({ key, label }) => (
        <SignalRow
          key={key}
          label={label}
          status={(business.digitalPresence[key] ?? 'unknown') as SignalStatus}
        />
      ))}
      <p className="mt-5 text-[12px] leading-relaxed text-slate">
        “Not detected” means the signal was absent from the available business data. It is not
        confirmation that the business lacks it.
      </p>
    </div>
  );
}
