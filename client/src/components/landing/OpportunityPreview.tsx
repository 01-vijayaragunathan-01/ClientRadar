// ─── OpportunityPreview ───────────────────────────────────────────────────────
// A faithful, static rendering of a single opportunity as it appears inside the
// app. Used on the landing page so visitors see the real artefact rather than a
// stylised impression of one.

import { MapPin, Star } from 'lucide-react';
import { Chip } from '@/components/ui/Chip';
import { cn } from '@/lib/utils';

const REASONS = [
  'Restaurant is one of your stated target industries.',
  'No official website detected from the available business data.',
  'No online ordering detected — one of your listed services.',
  'No table booking detected — one of your listed services.',
  '1,127 reviews at 4.4 stars indicates sustained customer activity.',
  'Located 6 km from your base, inside your 25 km service radius.',
];

const SERVICES = ['Website', 'Online menu', 'Booking system', 'WhatsApp ordering'];

export function OpportunityPreview({ className }: { className?: string }) {
  return (
    <article
      className={cn(
        'w-full overflow-hidden rounded-3xl border border-line bg-panel shadow-2xl shadow-black/40',
        className
      )}
    >
      <div className="relative h-36">
        <img
          src="https://images.unsplash.com/photo-1466978913421-dad2ebd01d17?w=1200&h=500&fit=crop"
          alt=""
          loading="lazy"
          className="size-full object-cover opacity-55 grayscale"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-panel via-panel/40 to-transparent" />
      </div>

      <div className="p-7">
      <header className="flex items-start justify-between gap-6">
        <div className="min-w-0">
          <h3 className="font-display text-[19px] font-semibold tracking-[-0.02em] text-chalk">
            Anjappar Chettinad
          </h3>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] text-slate">
            <span className="inline-flex items-center gap-1.5">
              <MapPin size={12} />
              Egmore, Chennai
            </span>
            <span>Restaurant</span>
            <span className="inline-flex items-center gap-1.5">
              <Star size={11} className="fill-ash text-ash" />
              4.4 · 1,127 reviews
            </span>
          </div>
        </div>

        <div className="shrink-0 text-right">
          <div className="rounded-2xl bg-chalk px-4 py-2.5 font-mono text-[22px] leading-none font-semibold text-ink tabular-nums">
            91
          </div>
          <p className="mt-2 font-mono text-[9px] tracking-[0.16em] text-slate uppercase">
            Match score
          </p>
        </div>
      </header>

      <section className="mt-7 border-t border-line pt-6">
        <p className="mb-4 font-mono text-[10px] tracking-[0.2em] text-slate uppercase">
          Why this is an opportunity
        </p>
        <ul className="space-y-2.5">
          {REASONS.map((reason) => (
            <li key={reason} className="flex items-start gap-3 text-[13px] leading-relaxed text-ash">
              <span aria-hidden="true" className="mt-2 size-1 shrink-0 rounded-full bg-slate" />
              {reason}
            </li>
          ))}
        </ul>
      </section>

      <footer className="mt-7 border-t border-line pt-6">
        <p className="mb-3 font-mono text-[10px] tracking-[0.2em] text-slate uppercase">
          Services you could offer
        </p>
        <div className="flex flex-wrap gap-2">
          {SERVICES.map((service) => (
            <Chip key={service} size="sm">
              {service}
            </Chip>
          ))}
        </div>
      </footer>
      </div>
    </article>
  );
}
