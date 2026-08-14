// ─── Marquee ──────────────────────────────────────────────────────────────────
// Continuously scrolling strip of sample businesses. Currently not mounted on
// the landing page; drop <BusinessMarquee /> into Landing.tsx to bring it back.

import { MARQUEE_BUSINESSES } from '@/constants/landing';

export function BusinessMarquee() {
  // Duplicated once so the -50% keyframe loops seamlessly.
  const items = [...MARQUEE_BUSINESSES, ...MARQUEE_BUSINESSES];

  return (
    <section
      className="overflow-hidden border-b border-line bg-panel py-6"
      aria-label="Sample businesses in the dataset"
    >
      <p className="mb-2 text-center font-mono text-[10px] tracking-[0.2em] text-faint uppercase">
        Businesses analysed by ClientRadar
      </p>

      <div className="relative">
        <div className="flex w-max animate-marquee" aria-hidden="true">
          {items.map((business, i) => (
            <div key={`${business.name}-${i}`} className="flex shrink-0 items-center gap-3 px-6 py-4">
              <img
                src={business.img}
                alt=""
                loading="lazy"
                className="size-10 rounded-lg border border-line object-cover grayscale"
              />
              <div className="whitespace-nowrap">
                <p className="text-[12.5px] font-medium text-ash">{business.name}</p>
                <p className="text-[11px] text-faint">{business.type}</p>
              </div>
            </div>
          ))}
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-panel to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-panel to-transparent"
        />
      </div>
    </section>
  );
}
