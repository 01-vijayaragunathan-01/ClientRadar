// ─── HeroCarousel ─────────────────────────────────────────────────────────────
// Auto-advancing hero. Each slide carries its own imagery, copy and calls to
// action; the timer is the progress bar itself, so what the viewer sees and
// what drives the rotation are the same tween.

import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { HERO_SLIDES } from '@/constants/landing';
import { FerrofluidBackground } from '@/components/landing/FerrofluidBackground';
import { EASE, gsap, prefersReducedMotion } from '@/lib/motion';
import { cn } from '@/lib/utils';
import { scrollToSection } from '@/lib/scroll';

const SLIDE_SECONDS = 7;

/** Splits the middle headline line so one word can be set in the serif face. */
function MiddleLine({ text, emphasis }: { text: string; emphasis?: string }) {
  if (!emphasis || !text.includes(emphasis)) return <>{text}</>;
  const [before, after] = text.split(emphasis);
  return (
    <>
      {before}
      <span className="font-serif font-normal italic tracking-[-0.01em]">{emphasis}</span>
      {after}
    </>
  );
}

export function HeroCarousel() {
  const navigate = useNavigate();
  const [index, setIndex] = useState(0);

  const contentRef = useRef<HTMLDivElement>(null);
  const progressRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const timerRef = useRef<gsap.core.Tween | null>(null);
  const transitioning = useRef(false);
  const indexRef = useRef(0);
  indexRef.current = index;

  const slide = HERO_SLIDES[index];

  const goTo = useCallback((next: number) => {
    const current = indexRef.current;
    if (transitioning.current || next === current) return;

    transitioning.current = true;
    timerRef.current?.kill();

    if (prefersReducedMotion()) {
      setIndex(next);
      transitioning.current = false;
      return;
    }

    const outgoing = contentRef.current?.querySelectorAll('[data-slide-el], [data-slide-line]');
    if (!outgoing || outgoing.length === 0) {
      setIndex(next);
      return;
    }

    gsap.to(outgoing, {
      opacity: 0,
      y: -12,
      duration: 0.32,
      stagger: 0.03,
      ease: 'power2.in',
      onComplete: () => setIndex(next),
    });
  }, []);

  // Entrance for whichever slide is now mounted. React reuses these DOM nodes
  // between slides, so every tween states its endpoints explicitly rather than
  // reading whatever the outgoing animation left behind.
  useLayoutEffect(() => {
    const content = contentRef.current;
    if (!content) return;

    const lines = content.querySelectorAll('[data-slide-line]');
    const elements = content.querySelectorAll('[data-slide-el]');

    if (prefersReducedMotion()) {
      gsap.set([...lines, ...elements], { opacity: 1, y: 0, yPercent: 0 });
      transitioning.current = false;
      return;
    }

    const ctx = gsap.context(() => {
      gsap
        .timeline({ onComplete: () => (transitioning.current = false) })
        .fromTo(
          lines,
          { yPercent: 118, opacity: 1 },
          { yPercent: 0, opacity: 1, duration: 0.95, stagger: 0.08, ease: EASE }
        )
        .fromTo(
          elements,
          { opacity: 0, y: 18 },
          { opacity: 1, y: 0, duration: 0.7, stagger: 0.07, ease: EASE },
          0.2
        );
    }, content);

    return () => ctx.revert();
  }, [index]);

  // The progress bar is the clock: when it finishes filling, the slide advances.
  useLayoutEffect(() => {
    if (prefersReducedMotion()) return;

    const fills = progressRefs.current.filter(Boolean);
    gsap.set(fills, { scaleX: 0 });

    const active = progressRefs.current[index];
    if (!active) return;

    const tween = gsap.to(active, {
      scaleX: 1,
      duration: SLIDE_SECONDS,
      ease: 'none',
      onComplete: () => goTo((index + 1) % HERO_SLIDES.length),
    });
    timerRef.current = tween;

    return () => {
      tween.kill();
    };
  }, [index, goTo]);

  const pause = () => timerRef.current?.pause();
  const resume = () => timerRef.current?.resume();

  return (
    <section
      aria-roledescription="carousel"
      aria-label="What ClientRadar finds"
      // `isolate` forces this section to be its own stacking context, so the
      // layers below are ordered against each other rather than against the
      // page. Without it a negative z-index here paints beneath the root's
      // background colour and the canvas disappears entirely.
      className="relative isolate flex min-h-[92vh] flex-col justify-end overflow-hidden border-b border-line pt-32 pb-10"
      onMouseEnter={pause}
      onMouseLeave={resume}
      onFocusCapture={pause}
      onBlurCapture={resume}
    >
      {/* Ferrofluid field. The overlays that follow pull light out of the
          middle of the frame so the headline keeps its contrast, while leaving
          the filaments around the edges at full strength. */}
      <div aria-hidden="true" className="absolute inset-0 z-0">
        {/* Dialled right down — the fluid is background texture here, not the
            subject. This is the single knob for how present it is. */}
        <FerrofluidBackground className="size-full" intensity={0.12} />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-transparent to-ink/45" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_46%_38%_at_50%_46%,rgba(8,8,10,0.72),transparent_72%)]" />
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-5 sm:px-8 lg:px-12">
        <div ref={contentRef} className="mx-auto flex max-w-3xl flex-col items-center text-center">
          <p data-slide-el className="font-mono text-[10px] tracking-[0.22em] text-ash uppercase">
            {slide.eyebrow}
          </p>

          <h1 className="mt-7 font-display text-[2.7rem] leading-[1.03] font-semibold tracking-[-0.04em] text-chalk sm:text-[4rem] lg:text-[4.6rem]">
            {slide.headline.map((line, i) => (
              <span key={`${slide.id}-${i}`} className="block overflow-hidden pb-1">
                <span data-slide-line className="block">
                  {i === 1 ? <MiddleLine text={line} emphasis={slide.emphasis} /> : line}
                </span>
              </span>
            ))}
          </h1>

          <p
            data-slide-el
            className="mt-8 max-w-xl text-[16px] leading-relaxed text-ash sm:text-[17px]"
          >
            {slide.body}
          </p>

          <div data-slide-el className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <Button
              size="lg"
              onClick={() => navigate('/register')}
              rightIcon={<ArrowRight size={17} />}
            >
              {slide.primaryCta}
            </Button>
            <Button
              size="lg"
              variant="secondary"
              onClick={() => scrollToSection(slide.secondaryTarget)}
              rightIcon={<ArrowUpRight size={16} />}
            >
              {slide.secondaryCta}
            </Button>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="relative z-10 mx-auto mt-14 w-full max-w-7xl px-5 sm:px-8 lg:px-12">
        <div className="flex flex-col gap-6 border-t border-line/80 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 items-center gap-3 sm:gap-5">
            {HERO_SLIDES.map((s, i) => (
              <button
                key={s.id}
                onClick={() => goTo(i)}
                aria-label={`Show slide ${i + 1}: ${s.eyebrow}`}
                aria-current={i === index}
                className="group flex-1 cursor-pointer text-left"
              >
                <span className="block h-px w-full overflow-hidden bg-line-strong">
                  <span
                    ref={(el) => {
                      progressRefs.current[i] = el;
                    }}
                    className="block h-px origin-left scale-x-0 bg-chalk"
                  />
                </span>
                <span
                  className={cn(
                    'mt-3 hidden font-mono text-[10px] tracking-[0.14em] uppercase transition-colors sm:block',
                    i === index ? 'text-chalk' : 'text-faint group-hover:text-ash'
                  )}
                >
                  {s.eyebrow}
                </span>
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-5 sm:justify-end">
            <p aria-live="polite" className="font-mono text-[10px] tracking-wide text-faint">
              {slide.caption}
            </p>
            <div className="flex gap-1.5">
              <button
                onClick={() => goTo((index - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
                aria-label="Previous slide"
                className="cursor-pointer rounded-full border border-line p-2 text-ash transition-colors hover:border-line-strong hover:text-chalk"
              >
                <ArrowLeft size={14} />
              </button>
              <button
                onClick={() => goTo((index + 1) % HERO_SLIDES.length)}
                aria-label="Next slide"
                className="cursor-pointer rounded-full border border-line p-2 text-ash transition-colors hover:border-line-strong hover:text-chalk"
              >
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
