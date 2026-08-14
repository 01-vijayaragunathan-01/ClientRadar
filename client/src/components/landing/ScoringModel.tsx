// ─── ScoringModel ─────────────────────────────────────────────────────────────
// Shows the deterministic scoring formula with a fully worked example. The bars
// animate on scroll, but the numbers are plain text so the arithmetic can be
// checked by anyone who cares to add it up.

import { useLayoutEffect, useRef } from 'react';
import { EASE, gsap, prefersReducedMotion } from '@/lib/motion';
import { SCORE_FACTORS } from '@/constants/landing';

const TOTAL = SCORE_FACTORS.reduce((sum, f) => sum + (f.value * f.weight) / 100, 0);

export function ScoringModel() {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;

    const bars = el.querySelectorAll<HTMLElement>('[data-score-bar]');
    if (prefersReducedMotion()) {
      bars.forEach((bar) => {
        bar.style.transform = 'scaleX(1)';
      });
      return;
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        bars,
        { scaleX: 0 },
        {
          scaleX: 1,
          duration: 1.1,
          ease: EASE,
          stagger: 0.08,
          scrollTrigger: { trigger: el, start: 'top 75%', once: true },
        }
      );
    }, el);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={ref} className="overflow-hidden rounded-3xl border border-line bg-panel">
      {/* Column headings */}
      <div className="hidden grid-cols-12 gap-4 border-b border-line px-7 py-4 font-mono text-[10px] tracking-[0.16em] text-faint uppercase sm:grid">
        <span className="col-span-5">Factor</span>
        <span className="col-span-2 text-right">Weight</span>
        <span className="col-span-3 text-right">Score</span>
        <span className="col-span-2 text-right">Contribution</span>
      </div>

      <ul>
        {SCORE_FACTORS.map((factor) => {
          const contribution = (factor.value * factor.weight) / 100;
          return (
            <li key={factor.label} className="border-b border-line px-7 py-5">
              <div className="grid grid-cols-12 items-baseline gap-x-4 gap-y-2">
                <div className="col-span-12 sm:col-span-5">
                  <p className="text-[14px] font-medium text-chalk">{factor.label}</p>
                  <p className="mt-1 text-[12px] leading-relaxed text-slate">{factor.note}</p>
                </div>
                <span className="col-span-4 font-mono text-[13px] text-slate tabular-nums sm:col-span-2 sm:text-right">
                  {factor.weight}%
                </span>
                <span className="col-span-4 font-mono text-[13px] text-ash tabular-nums sm:col-span-3 sm:text-right">
                  {factor.value}
                </span>
                <span className="col-span-4 font-mono text-[13px] font-medium text-chalk tabular-nums sm:col-span-2 sm:text-right">
                  {contribution.toFixed(2)}
                </span>
              </div>

              {/* Bar length encodes the contribution relative to the largest possible one (25). */}
              <div className="mt-4 h-px w-full bg-line">
                <div
                  data-score-bar
                  className="h-px origin-left bg-chalk"
                  style={{ width: `${(contribution / 25) * 100}%` }}
                />
              </div>
            </li>
          );
        })}
      </ul>

      <div className="flex flex-wrap items-baseline justify-between gap-4 bg-raised px-7 py-6">
        <div>
          <p className="font-mono text-[10px] tracking-[0.2em] text-slate uppercase">Final score</p>
          <p className="mt-1.5 text-[12px] text-slate">
            Sum of weighted contributions, rounded for display.
          </p>
        </div>
        <p className="font-display text-[2.6rem] leading-none font-semibold tracking-[-0.04em] text-chalk tabular-nums">
          {TOTAL.toFixed(2)}
        </p>
      </div>
    </div>
  );
}
