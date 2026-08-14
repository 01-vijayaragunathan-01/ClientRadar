// ─── HorizontalShowcase ───────────────────────────────────────────────────────
// On large screens the section pins and the panel track scrubs sideways with
// vertical scroll. Below that breakpoint pinning is dropped entirely and the
// track becomes a native swipeable row — pinned horizontal scrolling on touch
// fights the browser's own gesture handling.

import { useLayoutEffect, useRef } from 'react';
import { SECTOR_PANELS } from '@/constants/landing';
import { gsap, prefersReducedMotion } from '@/lib/motion';

export function HorizontalShowcase() {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    if (!section || !track || prefersReducedMotion()) return;

    const mm = gsap.matchMedia();

    mm.add('(min-width: 1024px)', () => {
      // Recomputed on every refresh so a resize or a late-loading image cannot
      // leave the track ending short of, or past, the last panel.
      const distance = () => Math.max(0, track.scrollWidth - section.offsetWidth);

      gsap.to(track, {
        x: () => -distance(),
        ease: 'none',
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: () => `+=${distance()}`,
          pin: true,
          scrub: 0.6,
          invalidateOnRefresh: true,
          anticipatePin: 1,
        },
      });

      if (progressRef.current) {
        gsap.fromTo(
          progressRef.current,
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top top',
              end: () => `+=${distance()}`,
              scrub: true,
              invalidateOnRefresh: true,
            },
          }
        );
      }

      // No manual teardown here on purpose: everything created inside a
      // matchMedia callback is reverted by `mm.revert()` below. Killing the
      // ScrollTrigger by hand tears down the tween but leaves the pin spacer
      // behind in the DOM, and the re-created trigger then measures against
      // that stale wrapper and never pins.
    });

    return () => mm.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="sectors"
      aria-label="Opportunity patterns by sector"
      className="relative overflow-hidden border-b border-line bg-panel lg:h-screen"
    >
      <div className="mx-auto flex h-full max-w-[100rem] flex-col px-5 py-20 sm:px-8 lg:px-12 lg:py-0">
        {/* Heading rail */}
        <div className="flex shrink-0 flex-col gap-5 lg:h-40 lg:flex-row lg:items-end lg:justify-between lg:pb-8">
          <div>
            <p className="font-mono text-[10px] tracking-[0.22em] text-slate uppercase">
              Patterns in the data
            </p>
            <h2 className="mt-4 font-display text-[2.1rem] leading-[1.08] font-semibold tracking-[-0.035em] text-chalk sm:text-[2.6rem]">
              The same gaps, sector after sector.
            </h2>
          </div>
          <p className="max-w-sm text-[14px] leading-relaxed text-ash">
            Every business in the dataset is checked against the same signals. Grouped by sector, the
            absences form a pattern you can build a service offer around.
          </p>
        </div>

        {/* Track */}
        <div className="-mx-5 flex-1 overflow-x-auto px-5 pb-4 sm:-mx-8 sm:px-8 lg:mx-0 lg:overflow-visible lg:px-0 lg:pb-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <div
            ref={trackRef}
            className="flex w-max snap-x snap-mandatory gap-5 lg:snap-none lg:items-center"
          >
            {SECTOR_PANELS.map((panel) => (
              <article
                key={panel.id}
                className="flex w-[78vw] shrink-0 snap-start flex-col overflow-hidden rounded-3xl border border-line bg-ink sm:w-[26rem] lg:h-[26rem] lg:w-[34rem] lg:flex-row"
              >
                <div className="relative h-44 shrink-0 overflow-hidden lg:h-auto lg:w-[42%]">
                  <img
                    src={panel.image}
                    alt=""
                    loading="lazy"
                    className="size-full object-cover opacity-70 grayscale"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/20 to-transparent lg:bg-gradient-to-r" />
                  <span className="absolute top-5 left-5 font-mono text-[10px] tracking-[0.18em] text-chalk uppercase">
                    {panel.index}
                  </span>
                </div>

                <div className="flex flex-1 flex-col justify-between p-7">
                  <div>
                    <div className="flex items-baseline justify-between gap-4">
                      <h3 className="font-display text-[1.25rem] font-semibold tracking-[-0.025em] text-chalk">
                        {panel.sector}
                      </h3>
                      <span className="font-mono text-[10px] whitespace-nowrap text-faint">
                        {panel.count}
                      </span>
                    </div>
                    <p className="mt-4 text-[14px] leading-snug font-medium text-ash">
                      {panel.headline}
                    </p>
                    <p className="mt-3 text-[13px] leading-relaxed text-slate">{panel.body}</p>
                  </div>

                  <div className="mt-7 border-t border-line pt-5">
                    <p className="mb-3 font-mono text-[9px] tracking-[0.18em] text-faint uppercase">
                      Most common gaps
                    </p>
                    <ul className="flex flex-wrap gap-1.5">
                      {panel.commonGaps.map((gap) => (
                        <li
                          key={gap}
                          className="rounded-full border border-line bg-elevated px-2.5 py-1 text-[11px] text-ash"
                        >
                          {gap}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>

        {/* Scrub progress — desktop only, where the pinned tween drives it */}
        <div className="hidden shrink-0 items-center gap-4 lg:flex lg:h-24">
          <span className="h-px flex-1 overflow-hidden bg-line">
            <span ref={progressRef} className="block h-px origin-left scale-x-0 bg-chalk" />
          </span>
          <span className="font-mono text-[10px] tracking-[0.16em] text-faint uppercase">
            Keep scrolling
          </span>
        </div>
      </div>
    </section>
  );
}
