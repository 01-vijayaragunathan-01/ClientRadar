// ─── TradeWorkflows ───────────────────────────────────────────────────────────
// Five freelancers, five different pipelines. Scrolling the list on the right
// swaps the image and workflow on the left, which is the clearest way to show
// that the engine adapts to the trade rather than running one fixed search.
//
// The left column is sticky rather than pinned: sticky is handled natively by
// the browser, survives resize without recalculation, and cannot leave a stale
// pin spacer behind the way a mis-torn-down ScrollTrigger pin can.

import { useLayoutEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { EASE, gsap, prefersReducedMotion } from '@/lib/motion';
import { TRADE_WORKFLOWS } from '@/constants/trades';
import { cn } from '@/lib/utils';

export function TradeWorkflows() {
  const [active, setActive] = useState(0);
  const sectionRef = useRef<HTMLElement>(null);
  const imageWrapRef = useRef<HTMLDivElement>(null);

  // Each row reports itself as it passes the middle of the viewport.
  useLayoutEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const rows = section.querySelectorAll<HTMLElement>('[data-trade-row]');
    if (rows.length === 0) return;

    if (prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      rows.forEach((row, index) => {
        gsap.to(row, {
          scrollTrigger: {
            trigger: row,
            start: 'top 60%',
            end: 'bottom 60%',
            onEnter: () => setActive(index),
            onEnterBack: () => setActive(index),
          },
        });
      });
    }, section);

    return () => ctx.revert();
  }, []);

  // Cross-fade the artwork whenever the active trade changes.
  useLayoutEffect(() => {
    const wrap = imageWrapRef.current;
    if (!wrap || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        wrap.querySelectorAll('[data-trade-visual]'),
        { opacity: 0, scale: 1.06 },
        { opacity: 1, scale: 1, duration: 0.9, ease: EASE }
      );
    }, wrap);

    return () => ctx.revert();
  }, [active]);

  const current = TRADE_WORKFLOWS[active];

  return (
    <section
      ref={sectionRef}
      id="trades"
      aria-label="How the engine adapts to each trade"
      className="relative border-b border-line bg-ink"
    >
      <div className="mx-auto max-w-7xl px-5 py-24 sm:px-8 sm:py-28 lg:px-12 lg:py-32">
        <div className="max-w-2xl">
          <p className="font-mono text-[10px] tracking-[0.22em] text-slate uppercase">
            One engine, many trades
          </p>
          <h2 className="mt-5 font-display text-[2.1rem] leading-[1.08] font-semibold tracking-[-0.035em] text-chalk sm:text-[2.8rem]">
            A resin artist and a web
            <br />
            developer are not looking
            <br />
            for the same thing.
          </h2>
          <p className="mt-6 text-[15px] leading-relaxed text-ash">
            The same businesses run through the same checks, but what counts as an opportunity
            depends entirely on what you sell. Scroll to see the pipeline change.
          </p>
        </div>

        <div className="mt-16 grid gap-12 lg:mt-20 lg:grid-cols-12 lg:gap-16">
          {/* Sticky visual */}
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-24" ref={imageWrapRef}>
              <div className="relative aspect-4/5 overflow-hidden rounded-3xl border border-line">
                <img
                  key={current.id}
                  data-trade-visual
                  src={current.image}
                  alt=""
                  loading="lazy"
                  className="size-full object-cover opacity-70 grayscale"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/25 to-transparent" />

                <div className="absolute inset-x-0 bottom-0 p-7">
                  <p className="font-mono text-[10px] tracking-[0.18em] text-ash uppercase">
                    {String(active + 1).padStart(2, '0')} / {String(TRADE_WORKFLOWS.length).padStart(2, '0')}
                  </p>
                  <p
                    key={`${current.id}-title`}
                    data-trade-visual
                    className="mt-3 font-display text-[1.7rem] leading-tight font-semibold tracking-[-0.03em] text-chalk"
                  >
                    {current.trade}
                  </p>
                  <p
                    key={`${current.id}-says`}
                    data-trade-visual
                    className="mt-3 font-serif text-[15px] leading-relaxed text-ash italic"
                  >
                    {current.says}
                  </p>
                </div>
              </div>

              {/* Workflow for the active trade */}
              <ol className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line">
                {current.workflow.map((step, i) => (
                  <li key={step} className="bg-panel px-5 py-4">
                    <span className="font-mono text-[9px] tracking-[0.16em] text-faint">
                      0{i + 1}
                    </span>
                    <p className="mt-2 text-[12.5px] leading-snug text-ash">{step}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          {/* Scrolling rows */}
          <ul className="lg:col-span-7">
            {TRADE_WORKFLOWS.map((trade, index) => {
              const isActive = index === active;
              return (
                <li
                  key={trade.id}
                  data-trade-row
                  className={cn(
                    'border-t border-line py-10 transition-opacity duration-500 first:border-t-0 first:pt-0 lg:py-14',
                    isActive ? 'opacity-100' : 'opacity-40'
                  )}
                >
                  <button
                    onClick={() => setActive(index)}
                    className="w-full cursor-pointer text-left"
                    aria-current={isActive}
                  >
                    <div className="flex items-baseline gap-5">
                      <span className="font-mono text-[11px] text-faint tabular-nums">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <h3 className="font-display text-[1.5rem] font-semibold tracking-[-0.03em] text-chalk sm:text-[1.8rem]">
                        {trade.trade}
                      </h3>
                    </div>

                    <p className="mt-4 pl-10 text-[14.5px] leading-relaxed text-ash">
                      <span className="text-slate">Finds </span>
                      {trade.clients}
                    </p>

                    <ul className="mt-5 flex flex-wrap gap-2 pl-10">
                      {trade.looksFor.map((signal) => (
                        <li
                          key={signal}
                          className={cn(
                            'rounded-full border px-3 py-1.5 text-[11.5px] transition-colors',
                            isActive
                              ? 'border-line-strong bg-elevated text-ash'
                              : 'border-line text-slate'
                          )}
                        >
                          {signal}
                        </li>
                      ))}
                    </ul>

                    {isActive && (
                      <p className="mt-5 flex items-center gap-2 pl-10 font-mono text-[10px] tracking-[0.16em] text-faint uppercase">
                        Showing this pipeline <ArrowRight size={11} />
                      </p>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
