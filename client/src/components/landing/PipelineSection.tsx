// ─── PipelineSection ──────────────────────────────────────────────────────────
// What the product actually does, end to end. A vertical rule draws itself as
// the section scrolls and each stage lifts in behind it, so the six steps read
// as one continuous process rather than six unrelated cards.

import { useLayoutEffect, useRef } from 'react';
import { EASE, gsap, prefersReducedMotion } from '@/lib/motion';
import { PIPELINE_STAGES } from '@/constants/trades';
import { RhombusField } from '@/components/landing/RhombusField';

export function PipelineSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const railRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    const rail = railRef.current;
    if (!section) return;

    if (prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      // The rail fills in step with scroll position through the list.
      if (rail) {
        gsap.fromTo(
          rail,
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: section.querySelector('[data-stages]'),
              start: 'top 70%',
              end: 'bottom 80%',
              scrub: 0.8,
            },
          }
        );
      }

      gsap.utils.toArray<HTMLElement>('[data-stage]').forEach((stage) => {
        gsap.from(stage, {
          opacity: 0,
          y: 34,
          duration: 0.9,
          ease: EASE,
          scrollTrigger: { trigger: stage, start: 'top 88%', once: true },
        });
      });
    }, section);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="what-it-does"
      aria-label="What ClientRadar does"
      className="relative overflow-hidden border-b border-line bg-panel"
    >
      <RhombusField />

      <div className="relative mx-auto max-w-7xl px-5 py-24 sm:px-8 sm:py-28 lg:px-12 lg:py-32">
        <div className="max-w-2xl">
          <p className="font-mono text-[10px] tracking-[0.22em] text-slate uppercase">
            What this actually does
          </p>
          <h2 className="mt-5 font-display text-[2.1rem] leading-[1.08] font-semibold tracking-[-0.035em] text-chalk sm:text-[2.8rem]">
            Six steps between
            <br />
            a sentence and a
            <br />
            list you can work.
          </h2>
          <p className="mt-6 text-[15px] leading-relaxed text-ash">
            Only one of them involves a language model, and it happens before anything is scored.
            The rest is data and arithmetic.
          </p>
        </div>

        <div data-stages className="relative mt-16 lg:mt-24">
          {/* The rail sits behind the numbers, hidden on small screens where the
              layout stacks and a vertical line would cut through the copy. */}
          <span
            aria-hidden="true"
            className="absolute top-2 bottom-2 left-[7px] hidden w-px bg-line lg:block"
          >
            <span ref={railRef} className="block h-full w-px origin-top bg-chalk" />
          </span>

          <ol className="space-y-14 lg:space-y-20">
            {PIPELINE_STAGES.map((stage) => (
              <li key={stage.index} data-stage className="relative lg:pl-16">
                <span
                  aria-hidden="true"
                  className="absolute top-2 left-0 hidden size-4 rotate-45 border border-line-strong bg-panel lg:block"
                />

                <div className="grid gap-4 lg:grid-cols-12 lg:gap-10">
                  <div className="lg:col-span-4">
                    <p className="font-mono text-[11px] text-faint tabular-nums">{stage.index}</p>
                    <h3 className="mt-3 font-display text-[1.35rem] leading-tight font-semibold tracking-[-0.025em] text-chalk">
                      {stage.title}
                    </h3>
                  </div>

                  <div className="lg:col-span-8">
                    <p className="max-w-xl text-[14.5px] leading-relaxed text-ash">{stage.body}</p>
                    <p className="mt-4 inline-block rounded-full border border-line bg-ink px-3.5 py-1.5 font-mono text-[10.5px] tracking-wide text-slate">
                      {stage.output}
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
